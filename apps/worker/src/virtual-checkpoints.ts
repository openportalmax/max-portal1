import {
  uuid,
  valid,
  WORLD_SAVE_BYTES,
  type Scene,
  type WorldCheckpointSummary,
} from "../../../src/virtual.js";
import { readObject } from "./customer-auth";
import { liveWriter } from "./session-write";
import type { Env } from "./types";

const reply = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const unavailable = () => reply({ error: "Recovery point unavailable" }, 404);
const current =
  "(SELECT COALESCE(MAX(version),0) FROM virtual_revisions WHERE owner=c.owner AND world=c.world)";
const fields = `world id,token,base_version version,${current} currentVersion,updated`;
const limit = 20;

export async function checkpoints(
  request: Request,
  env: Env,
  owner: string,
  sessionId: string,
  id: string | null,
  eligible: string[],
) {
  if (request.method === "GET" && id === null) {
    const { results } = await env.DB.prepare(
      `SELECT ${fields},json_extract(scene,'$.name') name FROM virtual_checkpoints c WHERE owner=? ORDER BY updated DESC,world`,
    )
      .bind(owner)
      .all<WorldCheckpointSummary>();
    return reply({ checkpoints: results });
  }
  if (!uuid(id)) return unavailable();
  if (request.method === "GET") {
    const row = await env.DB.prepare(
      `SELECT ${fields},scene,
        (SELECT json_extract(r.scene,'$.viewers') FROM virtual_revisions r
         WHERE r.owner=c.owner AND r.world=c.world AND r.version=c.base_version) AS members
       FROM virtual_checkpoints c WHERE owner=? AND world=?`,
    )
      .bind(owner, id)
      .first<
        Omit<WorldCheckpointSummary, "name"> & {
          scene: string;
          members: string | null;
        }
      >();
    if (!row) return unavailable();
    const { members, ...point } = row;
    const scene = JSON.parse(point.scene) as Scene;
    if (!valid(scene)) return reply({ error: "Invalid recovery point" }, 500);
    // Preserve draft content for the owner, but never promote an unsaved
    // invitation or a stale grant into the editor's recovered membership.
    const currentMembers: unknown = members && JSON.parse(members);
    const recoveryViewers =
      point.version === point.currentVersion && Array.isArray(currentMembers)
        ? scene.viewers.filter(
            (id) => eligible.includes(id) && currentMembers.includes(id),
          )
        : [];
    return reply({ ...point, scene, recoveryViewers });
  }
  if (request.method !== "POST") return unavailable();
  const session = [sessionId, sessionId, owner];
  const body = await readObject(request, WORLD_SAVE_BYTES).catch(() => null);
  if (body && "remove" in body) {
    if (!uuid(body.remove))
      return reply({ error: "Invalid recovery point token" }, 400);
    const result = await env.DB.prepare(
      `DELETE FROM virtual_checkpoints WHERE owner=? AND world=? AND token=? AND ${liveWriter}`,
    )
      .bind(owner, id, body.remove, ...session)
      .run();
    return result.meta.changes
      ? reply({ removed: true })
      : reply({ error: "Recovery point changed. Refresh and try again." }, 409);
  }
  const { expected, token, version } = body ?? {};
  const scene = body?.scene as Scene;
  if (
    (expected !== null && !uuid(expected)) ||
    !uuid(token) ||
    token === expected ||
    typeof version !== "number" ||
    !Number.isSafeInteger(version) ||
    version < 0 ||
    !valid(scene) ||
    scene.viewers.some((viewer) => !eligible.includes(viewer))
  ) {
    return reply({ error: "Invalid recovery point or membership" }, 400);
  }
  // Compare the previous token at write time. Checkpoints never append to the
  // shared world's revisions and cannot overwrite a checkpoint from another tab.
  const result = await env.DB.prepare(
    `INSERT INTO virtual_checkpoints(owner,world,token,base_version,scene)
     SELECT ?,?,?,?,? WHERE ${liveWriter}
       AND ? <= (SELECT COALESCE(MAX(version),0) FROM virtual_revisions WHERE owner=? AND world=?)
       AND (? IS NOT NULL OR (SELECT COUNT(*) FROM virtual_checkpoints WHERE owner=?) < ?)
       AND (? IS NULL OR EXISTS (SELECT 1 FROM virtual_checkpoints WHERE owner=? AND world=? AND token=?))
     ON CONFLICT(owner,world) DO UPDATE SET token=excluded.token,base_version=excluded.base_version,
       scene=excluded.scene,updated=CURRENT_TIMESTAMP WHERE virtual_checkpoints.token=?`,
  )
    .bind(
      owner,
      id,
      token,
      version,
      JSON.stringify(scene),
      ...session,
      version,
      owner,
      id,
      expected,
      owner,
      limit,
      expected,
      owner,
      id,
      expected,
      expected,
    )
    .run();
  return result.meta.changes
    ? reply({ token }, 201)
    : reply(
        {
          error:
            "Recovery point changed, session ended, or 20-point limit reached. Refresh before retrying.",
        },
        409,
      );
}
