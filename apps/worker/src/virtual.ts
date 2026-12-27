import { uuid, valid, type Scene } from "../../../src/virtual.js";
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
export async function virtual(request: Request, env: Env, user: StaffIdentity) {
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
    return unavailable();
  const edit = user.id === owner && user.role === "Governor";
  const eligible = (env.VIRTUAL_VIEWERS ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  if (!edit && !eligible.includes(user.id)) return unavailable();
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const version = url.searchParams.get("version");
  const scope = edit
    ? "owner=?"
    : `owner=? AND json_extract(scene,'$.archived')=0 AND EXISTS (SELECT 1 FROM json_each(scene,'$.viewers') WHERE value=?)`;
  const args = edit ? [owner] : [owner, user.id];
  if (request.method === "GET") {
    if (!id) {
      const list = await env.DB.prepare(
        `SELECT world id,version,saved,json_extract(scene,'$.name') name,json_extract(scene,'$.archived') archived FROM virtual_revisions a WHERE ${scope} AND ${latest} ORDER BY saved DESC`,
      )
        .bind(...args)
        .all();
      return reply({
        edit,
        eligible: edit ? eligible : [],
        worlds: list.results,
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
    if (!edit) scene.viewers = [];
    return reply({ version: row.version, scene });
  }
  if (!edit || request.method !== "POST" || !uuid(id)) return unavailable();
  const body = await readObject(request, 180000).catch(() => null);
  const scene = body?.scene as Scene;
  const base = body?.version;
  if (
    typeof base !== "number" ||
    !Number.isSafeInteger(base) ||
    base < 0 ||
    !valid(scene) ||
    scene.viewers.some((x) => !eligible.includes(x))
  )
    return reply({ error: "Invalid scene or membership" }, 400);
  // Compare and append in a single statement, including session revocation.
  const result = await env.DB.prepare(
    `INSERT INTO virtual_revisions(owner,world,version,scene)
 SELECT ?,?,?,? WHERE ?=(SELECT COALESCE(MAX(version),0) FROM virtual_revisions WHERE owner=? AND world=?) AND ${liveWriter}`,
  )
    .bind(
      owner,
      id,
      base + 1,
      JSON.stringify(scene),
      base,
      owner,
      id,
      user.sessionId,
      user.sessionId,
      owner,
    )
    .run();
  return result.meta.changes === 1
    ? reply({ version: base + 1 })
    : reply(
        {
          error:
            "Session ended or newer revision exists. Back up edits and reopen.",
        },
        409,
      );
}
