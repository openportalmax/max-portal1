import {
  createProofWorld,
  applyWorldAction,
  type ProofWorld,
} from "../../../max-core/world/proof";
import { readObject } from "./customer-auth";
import { parseAction } from "./world-action";

type Row = { state_json: string; version: number };
const unpack = (row: Row) => ({
  world: JSON.parse(row.state_json) as ProofWorld,
  version: row.version,
});
const fail = (status: number, error: string) =>
  Response.json({ error }, { status });
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

// Called only after the Marketplace origin, customer store and session checks.
export async function customerSpaces(
  request: Request,
  database: D1Database,
  owner: string,
) {
  const db = database.withSession("first-primary");
  const path = new URL(request.url).pathname;
  const id = path.slice("/api/account/spaces/".length);
  const missing = () => fail(404, "Space not found");
  if (path !== "/api/account/spaces" && !uuid.test(id)) return missing();
  if (!id && request.method === "GET") {
    const { results } = await db
      .prepare(
        "SELECT id,json_extract(state_json,'$.name') AS name,version FROM customer_spaces WHERE customer_id=? ORDER BY updated_at DESC,rowid DESC LIMIT 20",
      )
      .bind(owner)
      .all();
    return Response.json(results);
  }
  if (request.method !== "GET" && request.method !== "POST")
    return fail(405, "Method not allowed");
  let body: Record<string, unknown> = {};
  if (request.method === "POST") {
    try {
      body = await readObject(request, 4096);
    } catch {
      return fail(400, "Expected a small JSON object");
    }
  }
  if (!id) {
    const { name, key } = body;
    if (
      Object.keys(body).length !== 2 ||
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 60 ||
      /[\x00-\x1f\x7f]/.test(name) ||
      typeof key !== "string" ||
      !uuid.test(key)
    )
      return fail(400, "Invalid space name or creation key");
    const world = createProofWorld(
      crypto.randomUUID(),
      name.trim(),
      "Explorer",
    );
    const result = await db
      .prepare(
        `INSERT INTO customer_spaces(id,customer_id,request_key,state_json)
 SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM customer_spaces WHERE customer_id=?)<20
 ON CONFLICT(customer_id,request_key) DO NOTHING`,
      )
      .bind(world.id, owner, key, JSON.stringify(world), owner)
      .run();
    const saved = await db
      .prepare(
        "SELECT state_json,version FROM customer_spaces WHERE customer_id=? AND request_key=?",
      )
      .bind(owner, key)
      .first<Row>();
    if (!saved) return fail(409, "Space limit reached (20)");
    const data = unpack(saved);
    if (data.world.name !== world.name)
      return fail(409, "Creation key already used");
    return Response.json(data, { status: result.meta.changes ? 201 : 200 });
  }
  const row = await db
    .prepare(
      "SELECT state_json,version FROM customer_spaces WHERE customer_id=? AND id=?",
    )
    .bind(owner, id)
    .first<Row>();
  if (!row) return missing();
  const data = unpack(row);
  if (request.method === "GET") return Response.json(data);
  const action = parseAction(body.action);
  if (
    Object.keys(body).length !== 2 ||
    !Number.isSafeInteger(body.version) ||
    !action ||
    action.type === "enter" ||
    action.type === "enable-agent"
  )
    return fail(400, "Invalid space action");
  const conflict = () => fail(409, "Space changed. Reload before continuing.");
  if (body.version !== row.version) return conflict();
  const world = applyWorldAction(data.world, action);
  const updated = await db
    .prepare(
      `UPDATE customer_spaces SET state_json=?,version=version+1,updated_at=CURRENT_TIMESTAMP
 WHERE customer_id=? AND id=? AND version=?`,
    )
    .bind(JSON.stringify(world), owner, id, row.version)
    .run();
  return updated.meta.changes === 1
    ? Response.json({ world, version: row.version + 1 })
    : conflict();
}
