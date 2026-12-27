import {
  uuid,
  valid,
  WORLD_SAVE_BYTES,
  type Scene,
  type Summary,
  type ComponentAsset,
} from "../../../src/virtual.js";
import { checkpoints } from "./virtual-checkpoints.js";
import type { Env } from "./types";
import type { StaffIdentity } from "./access";
import { readObject } from "./customer-auth";
import { liveWriter } from "./session-write";

const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const unavailable = () =>
  reply({ error: "Private workspace unavailable" }, 404);
const latest =
  "version=(SELECT MAX(version) FROM virtual_revisions b WHERE b.owner=a.owner AND b.world=a.world)";
/** Shared gate for Virtual and its read-only MII preflight. */
export function privateVirtualAccess(env: Env, user: StaffIdentity) {
  const owner = env.VIRTUAL_ARCHITECT;
  if (
    !owner ||
    env.ENVIRONMENT !== "development" ||
    env.ENV !== "development" ||
    !user.sessionId ||
    env.MARKETPLACE_DOMAIN ||
    ["governor", "admin", "operator", "readonly", "dev-bypass"].includes(
      user.id,
    )
  )
    return null;
  const edit = user.id === owner && user.role === "Governor";
  const eligible = (env.VIRTUAL_VIEWERS ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  return edit || eligible.includes(user.id)
    ? { owner, sessionId: user.sessionId, edit, eligible }
    : null;
}

export async function virtual(request: Request, env: Env, user: StaffIdentity) {
  const access = privateVirtualAccess(env, user);
  if (!access) return unavailable();
  const { owner, sessionId, edit, eligible } = access;
  const url = new URL(request.url);
  if (url.searchParams.get("library") === "components") {
    return edit ? components(request, env, owner, sessionId) : unavailable();
  }
  const id = url.searchParams.get("id");
  if (url.searchParams.has("checkpoints")) {
    return edit
      ? checkpoints(request, env, owner, sessionId, id, eligible)
      : unavailable();
  }
  const version = url.searchParams.get("version");
  const scope = edit
    ? "owner=?"
    : `owner=? AND json_extract(scene,'$.archived')=0 AND EXISTS (SELECT 1 FROM json_each(scene,'$.viewers') WHERE value=?)`;
  const args = edit ? [owner] : [owner, user.id];
  const visible = `SELECT world,version,saved,scene FROM virtual_revisions a WHERE ${scope} AND ${latest}`;
  if (request.method === "GET") {
    if (!id) {
      const list = await env.DB.prepare(
        `WITH worlds AS (${visible})
         SELECT world id,version,saved,json_extract(scene,'$.name') name,
           json_extract(scene,'$.archived') archived,
           json_extract(scene,'$.domain') domain,
           json_extract(scene,'$.institution') institution,
           json_array_length(scene,'$.parts') components,
           (SELECT json_group_array(DISTINCT dest.world)
            FROM json_each(src.scene,'$.parts') part
            JOIN worlds dest ON dest.world=json_extract(part.value,'$.target')
            WHERE json_extract(part.value,'$.kind')='portal'
            AND json_extract(dest.scene,'$.archived')=0) destinations
         FROM worlds src ORDER BY saved DESC, id`,
      )
        .bind(...args)
        .all<
          Omit<Summary, "destinations" | "archived"> & {
            destinations: string;
            archived: 0 | 1;
          }
        >();
      return reply({
        edit,
        eligible: edit ? eligible : [],
        worlds: list.results.map((row) => ({
          ...row,
          archived: Boolean(row.archived),
          destinations: JSON.parse(row.destinations) as string[],
        })),
      });
    }
    if (!uuid(id) || (version && !edit)) return unavailable();
    const row = await env.DB.prepare(
      `SELECT version,scene FROM virtual_revisions a WHERE ${scope} AND world=? AND ${version ? "version=?" : latest}`,
    )
      .bind(...args, id, ...(version ? [version] : []))
      .first<{ version: number; scene: string }>();
    if (!row) return unavailable();
    const scene: Scene = JSON.parse(row.scene);
    if (!valid(scene)) return reply({ error: "Invalid stored revision" }, 500);
    if (!edit) {
      scene.viewers = [];
      const reachable = await env.DB.prepare(
        `SELECT world FROM (${visible}) WHERE world IN
          (SELECT value FROM json_each(?))`,
      )
        .bind(
          ...args,
          JSON.stringify(
            scene.parts.flatMap((p) => (p.target ? [p.target] : [])),
          ),
        )
        .all<{ world: string }>();
      const allowed = new Set(reachable.results.map(({ world }) => world));
      for (const part of scene.parts) {
        if (!allowed.has(part.target)) part.target = "";
      }
    }
    return reply({ version: row.version, scene });
  }
  if (!edit || request.method !== "POST" || !uuid(id)) return unavailable();
  const saveKey = request.headers.get("Idempotency-Key");
  if (saveKey !== null && !uuid(saveKey))
    return reply({ error: "Invalid save key" }, 400);
  const body = await readObject(request, WORLD_SAVE_BYTES).catch(() => null);
  const scene = body?.scene as Scene;
  const base = body?.version;
  if (
    typeof base !== "number" ||
    !Number.isSafeInteger(base) ||
    base < 0 ||
    base >= Number.MAX_SAFE_INTEGER ||
    !valid(scene) ||
    scene.viewers.some((x) => !eligible.includes(x))
  )
    return reply({ error: "Invalid scene or membership" }, 400);
  // Compare and append in a single statement, including session revocation.
  const serialized = JSON.stringify(scene);
  const session = [sessionId, sessionId, owner];
  const append = env.DB.prepare(
    `INSERT INTO virtual_revisions(owner,world,version,scene,save_key)
     SELECT ?,?,?,?,? WHERE ?=(SELECT COALESCE(MAX(version),0) FROM virtual_revisions WHERE owner=? AND world=?)
     AND ${liveWriter} AND NOT EXISTS
       (SELECT 1 FROM virtual_revisions WHERE owner=? AND world=? AND save_key=?)`,
  ).bind(
    owner,
    id,
    base + 1,
    serialized,
    saveKey,
    base,
    owner,
    id,
    ...session,
    owner,
    id,
    saveKey,
  );
  if (saveKey !== null) {
    // Read the receipt in the same transaction. A key may only acknowledge
    // the original content and base, even after a newer revision was saved.
    const [, receipt] = await env.DB.batch<{ version: number }>([
      append,
      env.DB.prepare(
        `SELECT version FROM virtual_revisions WHERE owner=? AND world=? AND save_key=? AND version=? AND scene=? AND ${liveWriter}`,
      ).bind(owner, id, saveKey, base + 1, serialized, ...session),
    ]);
    if (receipt.results.length) return reply(receipt.results[0]);
  }
  const result = saveKey === null ? await append.run() : null;
  return result?.meta.changes === 1
    ? reply({ version: base + 1 })
    : reply(
        {
          error:
            "Session ended or newer revision exists. Back up edits and reopen.",
        },
        409,
      );
}

async function components(
  request: Request,
  env: Env,
  owner: string,
  sessionId: string,
) {
  if (request.method === "GET") {
    const { results } = await env.DB.prepare(
      `SELECT id,version,world,world_version worldVersion,component FROM virtual_components
       WHERE owner=? ORDER BY id,version DESC`,
    )
      .bind(owner)
      .all<Omit<ComponentAsset, "part"> & { component: string }>();
    return reply({
      assets: results.map(({ component, ...row }) => ({
        ...row,
        part: JSON.parse(component),
      })),
    });
  }
  if (request.method !== "POST") return unavailable();
  const body = await readObject(request, 2048).catch(() => null);
  const { id, world, worldVersion, part, version } = body ?? {};
  if (
    !uuid(id) ||
    !uuid(world) ||
    !uuid(part) ||
    typeof version !== "number" ||
    !Number.isSafeInteger(version) ||
    version < 0 ||
    version >= 20 ||
    typeof worldVersion !== "number" ||
    !Number.isSafeInteger(worldVersion) ||
    worldVersion < 1
  )
    return reply(
      {
        error:
          "Invalid component source or revision. Assets support up to 20 revisions.",
      },
      400,
    );
  // Copy from an owned, immutable revision; callers cannot submit arbitrary
  // content or attest to a source that does not exist. Drop world-specific links.
  const result = await env.DB.prepare(
    `INSERT INTO virtual_components(owner,id,version,world,world_version,source_part,component)
     SELECT ?,?,?,?,?,?,json_set(part.value,'$.target','','$.open',json('false'))
     FROM virtual_revisions a, json_each(a.scene,'$.parts') part
     WHERE a.owner=? AND a.world=? AND a.version=?
     AND json_extract(part.value,'$.id')=?
     AND ?=(SELECT COALESCE(MAX(version),0) FROM virtual_components WHERE owner=? AND id=?)
     AND (? > 0 OR (SELECT COUNT(*) FROM virtual_components WHERE owner=? AND version=1)<100)
     AND ${liveWriter}`,
  )
    .bind(
      owner,
      id,
      version + 1,
      world,
      worldVersion,
      part,
      owner,
      world,
      worldVersion,
      part,
      version,
      owner,
      id,
      version,
      owner,
      sessionId,
      sessionId,
      owner,
    )
    .run();
  return result.meta.changes === 1
    ? reply({ version: version + 1 }, 201)
    : reply(
        {
          error:
            "Component source unavailable, revision changed, session ended or the library has 100 assets.",
        },
        409,
      );
}
