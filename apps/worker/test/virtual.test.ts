import {
  applyD1Migrations,
  env,
  createExecutionContext,
  waitOnExecutionContext,
} from "cloudflare:test";
import type { D1Migration } from "@cloudflare/vitest-plugin";
import { expect, it } from "vitest";
import worker from "../src/index";
import { sha256 } from "../src/access";
import type { Env } from "../src/types";
import { create, plans, part } from "../../pages/src/virtual/templates";
import { valid } from "../../../src/virtual";

it("issues staff sessions, scopes membership and atomically appends recoverable revisions", async () => {
  const bindings = env as unknown as Env & { TEST_MIGRATIONS: D1Migration[] };
  await applyD1Migrations(bindings.DB, bindings.TEST_MIGRATIONS);
  const config = {
    ...bindings,
    ENV: "development",
    ENVIRONMENT: "development",
    VIRTUAL_ARCHITECT: "owner",
    VIRTUAL_VIEWERS: "guest",
    STAFF_JWT_SECRET: crypto.randomUUID(),
    STAFF_CREDENTIALS: JSON.stringify(
      await Promise.all(
        ["owner", "guest", "another"].map(async (id) => ({
          id,
          role: id === "guest" ? "Read Only" : "Governor",
          tokenSha256: await sha256("fixture-" + id),
        })),
      ),
    ),
  };
  async function call(
    path: string,
    token = "",
    body?: unknown,
    extra: Partial<Env> = {},
  ) {
    const ctx = createExecutionContext();
    const response = await worker.fetch(
      new Request("https://portal.test/api/" + path, {
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        method: body ? "POST" : "GET",
        body: JSON.stringify(body),
      }),
      { ...config, ...extra },
      ctx,
    );
    await waitOnExecutionContext(ctx);
    return response;
  }
  async function login(id: string) {
    const res = await call("auth/login", "", { credential: "fixture-" + id });
    expect(res.status).toBe(200);
    return ((await res.json()) as { accessToken: string }).accessToken;
  }
  const owner = await login("owner"),
    guest = await login("guest");
  const id = crypto.randomUUID(),
    path = "virtual?id=" + id;
  expect((await call(path)).status).toBe(401);
  expect((await call("virtual", "fixture-owner")).status).toBe(404);
  expect((await call("virtual", await login("another"))).status).toBe(404);
  expect(
    (await call("virtual", owner, undefined, { ENV: "production" })).status,
  ).toBe(404);
  for (const key of Object.keys(plans))
    expect(valid(create("Test", key))).toBe(true);
  const scene = create("City", "University");
  while (scene.parts.length < 256) scene.parts.push(part("tree"));
  const save = { scene, version: 0 };
  expect((await call(path, owner, save)).status).toBe(200);
  expect((await call(path, owner, save)).status).toBe(409);
  expect((await call(path, guest)).status).toBe(404);
  expect((await call(path, guest, save)).status).toBe(403);
  expect(
    (
      await call(path, owner, {
        version: 1,
        scene: { ...scene, parts: [...scene.parts, part("door")] },
      })
    ).status,
  ).toBe(400);
  const shared = { ...scene, name: "Campus", viewers: ["guest"] };
  expect((await call(path, owner, { version: 1, scene: shared })).status).toBe(
    200,
  );
  expect(await (await call(path, guest)).json()).toMatchObject({
    version: 2,
    scene: { name: "Campus", viewers: [] },
  });
  expect((await call(path + "&version=1", guest)).status).toBe(404);
  expect(
    await (await call(path + "&version=1", await login("owner"))).json(),
  ).toEqual({ version: 1, scene });
  expect((await call(path, owner, { version: 2, scene })).status).toBe(200);
  expect((await call(path, guest)).status).toBe(404);
  expect(await (await call("virtual", owner)).json()).toMatchObject({
    worlds: [{ id, version: 3, name: "City" }],
  });
  await config.DB.prepare(
    "UPDATE staff_sessions SET revoked_at=1 WHERE user_id='owner'",
  ).run();
  expect((await call(path, owner)).status).toBe(401);
});
