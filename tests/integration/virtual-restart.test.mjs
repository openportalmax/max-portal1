import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { build } from "esbuild";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readD1Migrations } from "@cloudflare/vitest-plugin";
import { backup, restore, digest } from "./sports-local-backup.mjs";
import { create } from "../../apps/pages/src/virtual/templates.ts";

test("reopen a private institution after Worker restart without reviving withdrawn membership", async () => {
  const bundle = await build({
    entryPoints: ["apps/worker/src/index.ts"],
    bundle: true,
    write: false,
    format: "esm",
    platform: "neutral",
    mainFields: ["browser", "module", "main"],
    conditions: ["worker", "browser"],
    external: ["cloudflare:*", "node:*"],
  });
  const root = await mkdtemp(join(tmpdir(), "virtual-reopen-"));
  const path = join(root, "original");
  const bindings = {
    ENV: "development",
    ENVIRONMENT: "development",
    VIRTUAL_ARCHITECT: "owner",
    VIRTUAL_VIEWERS: "guest",
    STAFF_JWT_SECRET: randomUUID(),
    STAFF_CREDENTIALS: JSON.stringify(
      ["owner", "guest"].map((id) => ({
        id,
        role: id === "owner" ? "Governor" : "Read Only",
        tokenSha256: createHash("sha256")
          .update("fixture-" + id)
          .digest("hex"),
      })),
    ),
  };
  const open = (directory = path) =>
    new Miniflare(
      convertV4MiniflareOptions({
        resourcePersistencePath: directory,
        cf: false,
        workers: [
          {
            name: "virtual",
            modules: true,
            script: bundle.outputFiles[0].text,
            compatibilityDate: "2026-10-26",
            compatibilityFlags: ["nodejs_compat"],
            d1Databases: { DB: "private-restart" },
            bindings,
          },
        ],
      }),
    );
  let worker;
  async function call(route, actor, body, status = 200, key = randomUUID()) {
    const response = await worker.dispatchFetch(
      "https://portal.test/api/" + route,
      {
        method: body ? "POST" : "GET",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": key,
          ...(actor && { Authorization: "Bearer " + actor.accessToken }),
        },
        body: JSON.stringify(body),
      },
    );
    assert.equal(
      response.status,
      status,
      route + " returned " + response.status,
    );
    return response.json();
  }
  const login = (id) =>
    call("auth/login", null, { credential: "fixture-" + id });
  try {
    worker = open();
    const db = await worker.getD1Database("DB");
    const migrations = await readD1Migrations("./apps/worker/d1/migrations");
    for (const migration of migrations)
      await db.batch(migration.queries.map((sql) => db.prepare(sql)));
    const owner = await login("owner"),
      guest = await login("guest");
    const id = randomUUID(),
      world = "virtual?id=" + id,
      point = "virtual?checkpoints&id=" + id;
    const shared = {
      ...create("Private gallery", "Art institute"),
      viewers: ["guest"],
    };
    await call(world, owner, { version: 0, scene: shared });
    assert.equal((await call(world, guest)).version, 1);
    const key = randomUUID(),
      removal = { version: 1, scene: { ...shared, viewers: [] } };
    await call(world, owner, removal, 200, key);
    const draft = {
      expected: null,
      token: randomUUID(),
      version: 2,
      scene: { ...shared, name: "Exhibition" },
    };
    await call(point, owner, draft, 201);
    await call("auth/revoke", owner, { sessionId: owner.sessionId });
    const inventory = async (store) =>
      digest(
        await Promise.all(
          [
            "SELECT * FROM virtual_revisions ORDER BY owner,world,version",
            "SELECT * FROM virtual_checkpoints ORDER BY owner,world",
            "SELECT id,revoked_at FROM staff_sessions ORDER BY id",
          ].map((sql) => store.prepare(sql).raw()),
        ),
      );
    const expected = await inventory(db);
    await worker.dispose();
    worker = undefined;
    // Reuse the Sports cold-copy rehearsal on this synthetic store only.
    const archive = await backup(root, path, migrations, expected);
    const candidate = await restore(
      root,
      archive,
      migrations,
      async (directory) => {
        const isolated = open(directory);
        try {
          return await inventory(await isolated.getD1Database("DB"));
        } finally {
          await isolated.dispose();
        }
      },
    );
    worker = open(candidate);
    await call(point, owner, undefined, 401);
    await call(world, guest, undefined, 404);
    const fresh = await login("owner");
    assert.deepEqual(await call(world, fresh, removal, 200, key), {
      version: 2,
    });
    const recovered = await call(point, fresh);
    assert.equal(recovered.id, id);
    assert.equal(recovered.token, draft.token);
    assert.equal(recovered.currentVersion, 2);
    assert.deepEqual(recovered.scene, draft.scene);
    assert.deepEqual(recovered.recoveryViewers, []);
    await call(world, fresh, {
      version: 2,
      scene: { ...recovered.scene, viewers: recovered.recoveryViewers },
    });
    await call(world, guest, undefined, 404);
    assert.deepEqual(await call(world + "&version=1", fresh), {
      version: 1,
      scene: shared,
    });
    assert.deepEqual(await call(world + "&version=2", fresh), {
      version: 2,
      scene: removal.scene,
    });
    assert.equal((await call(world, fresh)).version, 3);
  } finally {
    await worker?.dispose();
    await rm(root, { recursive: true, force: true });
  }
});
