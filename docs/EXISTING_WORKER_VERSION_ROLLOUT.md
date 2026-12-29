# Existing Worker version-only rollout

Target: `fresh-unisex-saloon`, with the dedicated production D1 database, not the staging database.

Configure Workers Builds on this branch:

- Build: `node scripts/build-production.mjs`
- Upload: `npx opennextjs-cloudflare upload`
- Build variable: `FRESH_SALON_PROD_D1_ID` (set the dedicated database UUID in the dashboard; never commit secrets)

The upload creates a version without moving production traffic. Verify the version URL, database health, public pages and protected admin routes; configure production OAuth and session secrets securely and verify login before promoting. Preserve the current active version and custom domain for rollback. Do not migrate the domain or enable paid R2.
