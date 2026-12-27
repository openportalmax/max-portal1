import { applyD1Migrations, env } from "cloudflare:test";
import { beforeAll, expect, it } from "vitest";
import type { D1Migration } from "@cloudflare/vitest-plugin";
import worker from "../../apps/worker/src/marketplace-worker";
import type { Env } from "../../apps/worker/src/types";
import { sha256 } from "../../apps/worker/src/access";
import { randomToken } from "../../apps/worker/src/customer-auth";
import seed from "../../apps/worker/d1/commercial-catalogue-seed.sql?raw";

const bindings = env as unknown as Env & { TEST_MIGRATIONS: D1Migration[]; OTHER_DB: D1Database };
const db = bindings.DB;
const origin = "https://market.test";
const slug = "commercial-catalogue-max-geos";
const seedCatalogue = (target = db) => target.batch(seed.replace(/^--.*$/gm, "").split(";")
  .map(query => query.trim()).filter(Boolean).map(query => target.prepare(query)));

beforeAll(() => applyD1Migrations(db, bindings.TEST_MIGRATIONS));

it("adds only catalogue candidates, preserves records on replay, and restricts discovery and purchase", async () => {
  const token = randomToken();
  await db.batch([
    db.prepare("INSERT INTO products(id,name,stage) VALUES('existing','Existing','Ready')"),
    db.prepare("INSERT INTO approvals(id,product_id,action,priority,risk,status) VALUES ('approved','existing','test','Low','Low','approved'),('pending','existing','test','Low','Low','pending')"),
    db.prepare("INSERT INTO customer_accounts(id,identity_subject,name) VALUES('buyer','buyer','Fixture buyer')"),
    db.prepare("INSERT INTO customer_sessions VALUES(?,'buyer',?)").bind(await sha256(token), Date.now() + 60_000),
  ]);
  const snapshots = async () => Promise.all([
    db.prepare("SELECT * FROM products WHERE id='existing'").all().then(result => result.results),
    db.prepare("SELECT * FROM approvals ORDER BY id").all().then(result => result.results),
    db.prepare("SELECT * FROM marketplace_orders ORDER BY id").all().then(result => result.results),
    db.prepare("SELECT * FROM marketplace_listing_events ORDER BY listing_id,revision,event").all().then(result => result.results),
  ]);
  const baseline = await snapshots();
  await seedCatalogue();
  const seeded = async () => Promise.all(["products", "marketplace_releases", "marketplace_offers"].map(table =>
    db.prepare(`SELECT * FROM ${table} WHERE id LIKE 'commercial-catalogue-%' ORDER BY id`).all().then(result => result.results)));
  const first = await seeded();
  expect(first.map(rows => rows.length)).toEqual([6, 6, 6]);
  expect(first[0].every(row => row.stage === "Idea")).toBe(true);
  expect(first[1].every(row => row.download_ref === "")).toBe(true);
  expect(first[2].every(row => row.qualification === "preview_only")).toBe(true);
  await seedCatalogue();
  expect(await seeded()).toEqual(first);

  function call(path: string, environment = "local", body?: unknown) {
    return worker.fetch(new Request(origin + path, {
      method: body === undefined ? "GET" : "POST",
      headers: { Origin: origin, Cookie: `max_session=${token}`, "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }), { ...bindings, ENVIRONMENT: environment, MARKETPLACE_ORIGIN: origin, ALLOWED_ORIGINS: origin });
  }

  const list = await call("/api/products");
  expect(list.status).toBe(200);
  const { items } = await list.json() as { items: Array<{ title: string; previewOnly?: boolean }> };
  expect(items.map(item => item.title).sort()).toEqual([
    "MAX-CHESS", "MAX-CREATORS STUDIO", "MAX-GEOS Intelligence", "MAX-ICV FIXER", "MAX-ICV WIDGET / SDK / API", "MY GM JOURNEY",
  ]);
  expect(items.every(item => item.previewOnly === true)).toBe(true);
  expect(await (await call(`/api/products/${slug}`)).json()).toMatchObject({ previewOnly: true });
  const creator = await (await call("/api/creators/commercial-catalogue")).json() as { name: string; items: typeof items };
  expect(creator.name).toBe("MAX-COMMERCE");
  expect(creator.items).toHaveLength(items.length);
  expect(creator.items).toEqual(expect.arrayContaining(items));
  for (const environment of ["staging", "production"]) {
    expect((await call(`/api/products/${slug}`, environment)).status).toBe(404);
    expect((await call("/api/creators/commercial-catalogue", environment)).status).toBe(404);
    expect(await (await call("/api/products", environment)).json()).toMatchObject({ items: [] });
  }
  const localReview = await call("/api/offers/review", "local", { releaseId: slug });
  expect(localReview.status).toBe(503);
  expect(await localReview.json()).toMatchObject({ code: "SERVICE_UNAVAILABLE" });
  const review = await call("/api/offers/review", "staging", { releaseId: slug });
  expect(review.status).toBe(404);
  expect(await review.json()).toMatchObject({ code: "OFFER_NOT_AVAILABLE" });
  expect(await snapshots()).toEqual(baseline);
});

it("rejects a conflicting catalogue ID without altering the existing record or partially seeding", async () => {
  const other = bindings.OTHER_DB;
  await applyD1Migrations(other, bindings.TEST_MIGRATIONS);
  await other.prepare("INSERT INTO products(id,name,stage) VALUES(?, 'Existing user record', 'Ready')").bind(slug).run();
  await expect(seedCatalogue(other)).rejects.toThrow(/conflicting_commercial_catalogue_records/);
  expect(await other.prepare("SELECT name FROM products WHERE id=?").bind(slug).first("name")).toBe("Existing user record");
  expect(await other.prepare("SELECT count(*) AS n FROM marketplace_releases").first("n")).toBe(0);
});
