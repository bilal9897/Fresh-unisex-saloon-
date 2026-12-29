import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const dbId = process.env.FRESH_SALON_PROD_D1_ID?.trim();
if (!dbId || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(dbId)) {
  console.error("Set FRESH_SALON_PROD_D1_ID to the dedicated production D1 database UUID.");
  process.exit(1);
}

const configPath = "wrangler.toml";
let config = readFileSync(configPath, "utf8");
const token = "REPLACE_WITH_PROD_D1_ID";
const databaseLine = /^database_id\s*=\s*"([^"]+)"\s*$/m;
const configuredId = config.match(databaseLine)?.[1];
if (!/^name\s*=\s*"fresh-unisex-saloon"\s*$/m.test(config) ||
    !/^account_id\s*=\s*"55c2745ba1e64dd9aa03901027b1e3d2"\s*$/m.test(config) ||
    !/^database_name\s*=\s*"fresh-salon-prod-db"\s*$/m.test(config) ||
    !/^SITE_ENV\s*=\s*"production"\s*$/m.test(config) ||
    (configuredId !== token && configuredId !== dbId)) {
  console.error("Production config safety check failed. Refusing to continue.");
  process.exit(1);
}
if (configuredId === token) {
  config = config.replace(databaseLine, `database_id = "${dbId}"`);
  writeFileSync(configPath, config);
}
if (readFileSync(configPath, "utf8").match(databaseLine)?.[1] !== dbId) {
  console.error("Production database binding verification failed.");
  process.exit(1);
}

const env = { ...process.env };
for (const match of config.matchAll(/^(NEXT_PUBLIC_[A-Z0-9_]+)\s*=\s*"([^"]*)"\s*$/gm)) {
  env[match[1]] = match[2];
}
const upload = process.argv.includes("--upload");
console.log(`Verified fresh-salon-prod-db binding (UUID suffix ${dbId.slice(-8)}) for ${upload ? "version-only upload" : "build"}.`);

const secretNames = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "SESSION_SECRET", "OAUTH_ENCRYPTION_KEY"];
const secrets = Object.fromEntries(secretNames.map(name => [name, env[name]?.trim() || ""]));
for (const name of secretNames) delete env[name];
delete env.GOOGLE_REDIRECT_URI;
let result;
if (upload) {
  const missing = secretNames.filter(name => !secrets[name]);
  if (missing.length) {
    console.error("Missing protected production Build secrets: " + missing.join(", "));
    process.exit(1);
  }
  if (!secrets.GOOGLE_CLIENT_ID.endsWith(".apps.googleusercontent.com") ||
      secrets.SESSION_SECRET.length < 32 || secrets.OAUTH_ENCRYPTION_KEY.length < 32 ||
      secrets.SESSION_SECRET === secrets.OAUTH_ENCRYPTION_KEY) {
    console.error("Production OAuth or session configuration failed validation.");
    process.exit(1);
  }
  const dir = mkdtempSync(join(tmpdir(), "fresh-salon-secrets-"));
  const path = join(dir, "worker-secrets.json");
  try {
    writeFileSync(path, JSON.stringify(secrets), { mode: 0o600 });
    console.log("Uploading required protected runtime secrets with candidate version.");
    result = spawnSync("npx", ["--no-install", "opennextjs-cloudflare", "upload", "--config", configPath, "--secrets-file", path], { env, stdio: "inherit" });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
} else {
  result = spawnSync("npm", ["run", "build:cf"], { env, stdio: "inherit" });
}
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
