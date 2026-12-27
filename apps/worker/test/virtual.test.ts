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
import { valid, WORLD_PART_LIMIT } from "../../../src/virtual";
import { importObj } from "../../../src/virtual-mesh";
import { virtualWorkspaceTarget, type MiiRun } from "../../../icvs/mii";

async function fixture(upgrade = false) {
  const source = env as unknown as Env & {
    TEST_MIGRATIONS: D1Migration[];
    OTHER_DB: D1Database;
  };
  // D1 state is shared within this file. Isolate the schema drift rehearsal.
  const bindings = { ...source, DB: upgrade ? source.OTHER_DB : source.DB };
  const migrations = bindings.TEST_MIGRATIONS;
  await applyD1Migrations(
    bindings.DB,
    migrations.filter((m) => m.name < "0061"),
  );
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
    key?: string,
    origin = "https://portal.test",
  ) {
    const ctx = createExecutionContext();
    const response = await worker.fetch(
      new Request(origin + "/api/" + path, {
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
          ...(key ? { "Idempotency-Key": key } : {}),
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
  const other = await login("another");
  const probe = (
    actor: string,
    key = crypto.randomUUID(),
    origin = "http://localhost",
    extra: Partial<Env> = {},
  ) =>
    call(
      "mii",
      actor,
      { command: virtualWorkspaceTarget + " BANG" },
      extra,
      key,
      origin,
    );
  async function result(response: Response) {
    expect(response.status).toBe(201);
    const { run } = await response.json<{ run: MiiRun }>();
    expect(run.target).toBe(virtualWorkspaceTarget);
    return run;
  }
  return {
    bindings,
    migrations,
    config,
    owner,
    other,
    guest,
    call,
    login,
    probe,
    result,
  };
}

it("checks Workspace storage in migration order and preserves data on ledger replay", async () => {
  const {
    bindings: { DB },
    migrations,
    probe,
    result,
    owner,
  } = await fixture(true);
  const stages = migrations.filter((m) => m.name >= "0061" && m.name < "0065");
  expect(stages.map((m) => m.name)).toEqual([
    "0061_virtual.sql",
    "0062_virtual_save_receipts.sql",
    "0063_virtual_components.sql",
    "0064_virtual_checkpoints.sql",
  ]);
  for (const [index, table] of [
    "virtual_revisions",
    "virtual_revisions",
    "virtual_components",
    "virtual_checkpoints",
  ].entries()) {
    const run = await result(await probe(owner));
    expect(run.results.at(-1)?.verification).toMatchObject({
      outcome: "blocked",
      boundary: "runtime",
      evidence: expect.stringContaining(table),
    });
    expect(run.results.some((r) => r.verification.worldId)).toBe(false);
    if (index === 3) {
      await DB.prepare(
        "INSERT INTO virtual_revisions(owner,world,version,scene) VALUES ('owner','sample',1,'{}')",
      ).run();
    }
    await applyD1Migrations(DB, [stages[index]!]);
  }
  await DB.prepare(
    "INSERT INTO virtual_checkpoints(owner,world,token,base_version,scene) VALUES ('owner','sample','keep',1,'{}')",
  ).run();
  await applyD1Migrations(DB, stages);
  const ledger = await DB.prepare(
    "SELECT name FROM d1_migrations WHERE name >= '0061' ORDER BY id",
  ).all<{ name: string }>();
  expect(ledger.results.map((row) => row.name)).toEqual(
    stages.map((m) => m.name),
  );
  const run = await result(await probe(owner));
  expect(run.results.at(-1)?.verification.outcome).toBe("passed");
  expect(
    await DB.prepare("SELECT scene FROM virtual_revisions").first("scene"),
  ).toBe("{}");
  expect(
    await DB.prepare("SELECT token FROM virtual_checkpoints").first("token"),
  ).toBe("keep");
  expect(
    await DB.prepare("SELECT count(*) n FROM proof_worlds").first("n"),
  ).toBe(0);
  await DB.prepare(
    "ALTER TABLE virtual_checkpoints RENAME COLUMN updated TO unavailable",
  ).run();
  expect(
    (await result(await probe(owner))).results.at(-1)?.verification.outcome,
  ).toBe("blocked");
});

it("isolates Workspace preflight receipts from World Lab and unauthorized actors", async () => {
  const { bindings, migrations, owner, other, guest, probe, call, result } =
    await fixture();
  await applyD1Migrations(bindings.DB, migrations);
  const inventory = "mii/snapshots?view=targets";
  for (const [actor, availability] of [
    [owner, "available"],
    [other, "blocked"],
  ] as const) {
    const response = await call(
      inventory,
      actor,
      undefined,
      {},
      undefined,
      "http://localhost",
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      targets: expect.arrayContaining([
        expect.objectContaining({
          id: virtualWorkspaceTarget,
          operations: [
            expect.objectContaining({ kind: "registered-check", availability }),
          ],
        }),
      ]),
    });
  }
  expect((await probe(guest)).status).toBe(403);
  for (const response of [
    await probe(other),
    await probe("fixture-owner"),
    await probe(owner, undefined, "https://portal.test"),
    await probe(owner, undefined, "http://localhost", { ENV: "production" }),
  ]) {
    expect((await result(response)).results.at(-1)?.verification).toMatchObject(
      {
        outcome: "blocked",
        boundary: "authorization",
      },
    );
  }
  expect((await probe("")).status).toBe(401);
  const keyForProbe = crypto.randomUUID();
  const passed = await result(await probe(owner, keyForProbe));
  expect(passed.status).toBe("partial");
  expect(passed.results.map((entry) => entry.space.id)).toEqual([
    "PORTAL-OS1",
    virtualWorkspaceTarget,
  ]);
  expect(passed.results.at(-1)?.verification).toEqual({
    outcome: "passed",
    evidence: expect.stringContaining("No world rows were read or changed."),
  });
  expect(await (await probe(owner, keyForProbe)).json()).toEqual({
    run: passed,
    replayed: true,
  });
  const receipt = await bindings.DB.prepare(
    "SELECT actor,resource FROM access_audit WHERE id=?",
  )
    .bind(passed.id + ":named-summary")
    .first<{ actor: string; resource: string }>();
  expect(receipt?.actor).toBe("owner");
  expect(JSON.parse(receipt!.resource)).toEqual(passed);
  expect(
    (
      await call(
        "mii",
        owner,
        { command: "MAX-VIRTUAL BANG" },
        {},
        keyForProbe,
        "http://localhost",
      )
    ).status,
  ).toBe(409);
  expect(
    (await result(await probe(other, keyForProbe))).results.at(-1)?.verification
      .boundary,
  ).toBe("authorization");
  for (const name of [
    "proof_worlds",
    "virtual_revisions",
    "virtual_components",
    "virtual_checkpoints",
    "orchestration_projects",
  ]) {
    expect(
      await bindings.DB.prepare(`SELECT COUNT(*) n FROM ${name}`).first("n"),
    ).toBe(0);
  }
});

it("issues staff sessions, scopes membership and atomically appends recoverable revisions", async () => {
  const {
    bindings,
    migrations,
    owner,
    other,
    guest,
    config,
    login,
    call,
    probe,
  } = await fixture();
  await applyD1Migrations(bindings.DB, migrations);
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
  while (scene.parts.length < WORLD_PART_LIMIT) scene.parts.push(part("tree"));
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
    worlds: [{ id, version: 3, name: "City", components: 512 }],
  });

  // Concurrent retries acknowledge one append. A changed body or a reused
  // key for a different base cannot overwrite or acknowledge content.
  const key = crypto.randomUUID();
  const write = { version: 3, scene: shared };
  const receipts = await Promise.all([
    call(path, owner, write, {}, key),
    call(path, owner, write, {}, key),
  ]);
  for (const receipt of receipts) {
    expect(receipt.status).toBe(200);
    expect(await receipt.json()).toEqual({ version: 4 });
  }
  expect((await call(path, owner, { ...write, scene }, {}, key)).status).toBe(
    409,
  );
  expect(
    (await call(path, owner, { ...write, version: 4 }, {}, key)).status,
  ).toBe(409);
  expect(
    (await call(path, owner, { ...write, version: 4 }, {}, "malformed")).status,
  ).toBe(400);
  expect(await (await call(path, owner)).json()).toEqual({
    version: 4,
    scene: shared,
  });

  const destination = crypto.randomUUID();
  const to = "virtual?id=" + destination;
  const portal = { ...part("portal"), target: destination };
  const linked = { ...shared, parts: [portal] };
  expect((await call(to, owner, { scene, version: 0 })).status).toBe(200);
  expect((await call(path, owner, { scene: linked, version: 4 })).status).toBe(
    200,
  );
  expect(await (await call("virtual", owner)).json()).toMatchObject({
    worlds: expect.arrayContaining([
      expect.objectContaining({ id, destinations: [destination] }),
    ]),
  });
  const assertViewerLink = async (target: string) => {
    expect(await (await call(path, guest)).json()).toMatchObject({
      scene: { parts: [{ id: portal.id, target }] },
    });
    expect(await (await call("virtual", guest)).json()).toMatchObject({
      worlds: expect.arrayContaining([
        expect.objectContaining({ id, destinations: target ? [target] : [] }),
      ]),
    });
  };
  await assertViewerLink("");
  expect((await call(to, owner, { scene: shared, version: 1 })).status).toBe(
    200,
  );
  await assertViewerLink(destination);
  expect(
    (
      await call(to, owner, {
        scene: { ...shared, archived: true },
        version: 2,
      })
    ).status,
  ).toBe(200);
  await assertViewerLink("");
  expect(
    await (await call(path, await login("owner"), write, {}, key)).json(),
  ).toEqual({ version: 4 });
  const assets = "virtual?library=components";
  const assetId = crypto.randomUUID();
  const source = {
    id: assetId,
    world: id,
    worldVersion: 5,
    part: portal.id,
    version: 0,
  };
  expect((await call(assets, guest)).status).toBe(404);
  expect((await call(assets, await login("another"))).status).toBe(404);
  expect(
    (await call(assets, owner, { ...source, worldVersion: 4 })).status,
  ).toBe(409);
  expect((await call(assets, owner, source)).status).toBe(201);
  expect((await call(assets, owner, source)).status).toBe(409);
  expect(
    (
      await call(assets, owner, {
        ...source,
        version: 1,
        worldVersion: 3,
        part: scene.parts[0].id,
      })
    ).status,
  ).toBe(201);
  expect(await (await call(assets, owner)).json()).toMatchObject({
    assets: [
      {
        id: assetId,
        version: 2,
        world: id,
        worldVersion: 3,
        part: scene.parts[0],
      },
      {
        id: assetId,
        version: 1,
        world: id,
        worldVersion: 5,
        part: { ...portal, target: "", open: false },
      },
    ],
  });
  const mesh = importObj(
    "v 0 0 0\nv 2 0 0\nv 0 1 0\nf 1 2 3",
    "fixture.obj",
    "Synthetic test fixture",
  );
  const model = { ...part("block"), kind: "mesh" as const, mesh };
  const working = {
    ...linked,
    name: "Private rehearsal",
    parts: [...linked.parts, model],
  };
  const drafts = "virtual?checkpoints";
  const checkpointPath = drafts + "&id=" + id;
  const token = crypto.randomUUID();
  const checkpoint = { expected: null, token, version: 5, scene: working };
  expect(
    (await call(checkpointPath, owner, { ...checkpoint, version: 6 })).status,
  ).toBe(409);
  expect((await call(checkpointPath, owner, checkpoint)).status).toBe(201);
  expect(
    (
      await call(checkpointPath, owner, {
        ...checkpoint,
        token: crypto.randomUUID(),
      })
    ).status,
  ).toBe(409);
  expect((await call(checkpointPath, guest)).status).toBe(404);
  expect((await call(checkpointPath, guest, checkpoint)).status).toBe(403);
  expect(
    (
      await call(checkpointPath, other, undefined, {
        VIRTUAL_ARCHITECT: "another",
      })
    ).status,
  ).toBe(404);
  expect(await (await call(path, guest)).json()).toMatchObject({
    version: 5,
    scene: { name: linked.name },
  });
  expect(await (await call(drafts, owner)).json()).toMatchObject({
    checkpoints: [{ id, name: working.name, version: 5, currentVersion: 5 }],
  });
  expect(
    await (await call(checkpointPath, await login("owner"))).json(),
  ).toMatchObject({
    scene: working,
    recoveryViewers: ["guest"],
    token,
    version: 5,
    currentVersion: 5,
  });
  const old = {
    ...working,
    parts: [{ ...model, mesh: { ...mesh, triangles: [1, 2, 3] } }],
  };
  expect((await call(path, owner, { version: 5, scene: old })).status).toBe(
    400,
  );
  expect((await call(path, owner, { version: 5, scene: working })).status).toBe(
    200,
  );
  expect(await (await call(path, guest)).json()).toMatchObject({
    version: 6,
    scene: { parts: [expect.anything(), model] },
  });
  expect(await (await call(checkpointPath, owner)).json()).toMatchObject({
    version: 5,
    currentVersion: 6,
    recoveryViewers: [],
  });
  expect(
    (
      await call(assets, owner, {
        ...source,
        id: crypto.randomUUID(),
        worldVersion: 6,
        part: model.id,
      })
    ).status,
  ).toBe(201);
  const replacement = crypto.randomUUID();
  expect(
    (
      await call(checkpointPath, owner, {
        ...checkpoint,
        expected: token,
        token: replacement,
      })
    ).status,
  ).toBe(201);
  expect((await call(checkpointPath, owner, { remove: token })).status).toBe(
    409,
  );
  expect(
    (await call(checkpointPath, owner, { remove: replacement })).status,
  ).toBe(200);
  expect((await call(checkpointPath, owner)).status).toBe(404);
  expect(await (await call(path, owner)).json()).toEqual({
    version: 6,
    scene: working,
  });
  await config.DB.prepare(
    "UPDATE staff_sessions SET revoked_at=1 WHERE user_id='owner'",
  ).run();
  expect((await call(path, owner)).status).toBe(401);
  expect((await call(path, owner, write, {}, key)).status).toBe(401);
  expect((await call(assets, owner)).status).toBe(401);
  expect((await call(checkpointPath, owner, checkpoint)).status).toBe(401);
  expect((await probe(owner)).status).toBe(401);
});
