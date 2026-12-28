# Fresh Salon — Cloudflare Deployment & Operations Guide

## 1. Architecture Summary

- **Framework**: Next.js 16 App Router (SSR + dynamic metadata + JSON-LD + incremental tag revalidation)
- **Edge Runtime**: Cloudflare Workers via `@opennextjs/cloudflare` (`src/worker.ts`)
- **Database**: Cloudflare D1 (`DB` binding, migrations in `migrations/`)
- **Media Storage**: Cloudflare R2 (`FRESH_MEDIA` binding, streamed via `/api/media/[...key]`)
- **Authentication**: Google OAuth 2.0 + HMAC-signed HTTP-only cookies + CSRF token enforcement + D1 allowlist (`freshsaloon9257@gmail.com`)

---

## 2. Local Development & Verification

```bash
npm install
cp .env.example .env.local
# Generate local secrets in .env.local:
# SESSION_SECRET=<64-hex-chars>
# OAUTH_ENCRYPTION_KEY=<64-hex-chars>

# Apply schema & verified Fresh Salon seed data to local D1
npm run db:migrate:local

# Typecheck & Next.js build
npm run typecheck
npm run build

# Build Cloudflare Worker bundle & preview locally
npm run build:cf
npm run preview:cf
```

---

## 3. Staging Provisioning on Cloudflare (Independent Resources Only)

> **Never reuse another site's D1 database, R2 bucket, Worker, or Zone.**

1. Authenticate Wrangler with the Fresh Salon Cloudflare account:
   ```bash
   npx wrangler login
   npx wrangler whoami
   ```
2. Create dedicated D1 database and R2 bucket:
   ```bash
   npx wrangler d1 create fresh-salon-db
   npx wrangler r2 bucket create fresh-salon-media
   ```
3. Paste the returned `database_id` into `wrangler.toml` (`REPLACE_WITH_FRESH_SALON_D1_DATABASE_ID`).
4. Apply remote D1 migrations:
   ```bash
   npm run db:migrate:remote
   ```
5. Set Worker secrets for staging:
   ```bash
   npx wrangler secret put SESSION_SECRET
   npx wrangler secret put OAUTH_ENCRYPTION_KEY
   npx wrangler secret put GOOGLE_CLIENT_ID
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   npx wrangler secret put GOOGLE_REDIRECT_URI
   ```
6. Optional analytics & Google API vars/secrets (when ready):
   - `NEXT_PUBLIC_SITE_URL` (`https://<staging-worker>.workers.dev` in staging)
   - `NEXT_PUBLIC_SITE_ENV=staging` (keeps `X-Robots-Tag: noindex, nofollow` and `Disallow: /` in `robots.txt`)
   - `NEXT_PUBLIC_GTM_ID`, `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_CLARITY_ID`, `NEXT_PUBLIC_GSC_VERIFICATION`
   - `GA4_PROPERTY_ID`, `GSC_SITE_URL`, `GBP_ACCOUNT_ID`, `GBP_LOCATION_ID`
7. Deploy staging build:
   ```bash
   npm run deploy:staging
   ```

---

## 4. Production Cutover Checklist (After Staging Approval Only)

> Current active production domain is **`https://freshsaloon.in`**. Only migrate to `https://freshsalon.in` later once purchased and explicitly approved.

1. Verify staging URL end-to-end (services editing, R2 uploads, booking submission, OAuth login, mobile/desktop responsiveness).
2. Update `SITE_ENV = "production"` and `NEXT_PUBLIC_SITE_URL = "https://freshsaloon.in"` (centralized in `lib/site-config.ts` and `wrangler.toml`).
3. Ensure `GOOGLE_REDIRECT_URI` matches the live origin (`https://freshsaloon.in/api/auth/google/callback`) and is authorized in Google Cloud Console.
4. Bind custom domain `freshsaloon.in` and `www.freshsaloon.in` to the Worker.
5. Verify `/robots.txt` allows indexing and `/sitemap.xml` emits `https://freshsaloon.in/...` URLs.
6. Only later, if migrating to `freshsalon.in`, flip `NEXT_PUBLIC_SITE_URL` / `PRODUCTION_DOMAIN` and execute [REDIRECT_MIGRATION_PLAN.md](./REDIRECT_MIGRATION_PLAN.md) after explicit owner confirmation.
