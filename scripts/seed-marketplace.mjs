import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

if (process.argv.length !== 2) {
  console.error("The commercial catalogue seeder takes no arguments and targets local Marketplace D1 only.");
  process.exit(1);
}

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const manifest = require.resolve("wrangler/package.json");
const cli = join(manifest, "..", require(manifest).bin.wrangler);
const result = spawnSync(process.execPath, [
  cli, "d1", "execute", "DB", "--local", "--config", "wrangler.marketplace.toml",
  "--file", "apps/worker/d1/commercial-catalogue-seed.sql",
], { cwd: root, stdio: "inherit" });

if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
