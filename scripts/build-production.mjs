import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const dbId = process.env.FRESH_SALON_PROD_D1_ID?.trim();
if (!dbId || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(dbId)) {
  console.error("Set FRESH_SALON_PROD_D1_ID to the dedicated production D1 database UUID.");
  process.exit(1);
}
const config = readFileSync("wrangler.toml", "utf8");
const token = 'REPLACE_WITH_PROD_D1_ID';
if (!config.includes('name = "fresh-unisex-saloon"') ||
    !config.includes('database_name = "fresh-salon-prod-db"') ||
    !config.includes('SITE_ENV = "production"') ||
    !config.includes(token)) {
  console.error("Production config safety check failed. Refusing to build.");
  process.exit(1);
}

const env = { ...process.env };
for (const match of config.matchAll(/^(NEXT_PUBLIC_[A-Z0-9_]+)\s*=\s*"([^"]*)"\s*$/gm)) {
  env[match[1]] = match[2];
}
writeFileSync("wrangler.toml", config.replace(token, dbId));

const result = spawnSync("npm", ["run", "build:cf"], { env, stdio: "inherit" });
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
