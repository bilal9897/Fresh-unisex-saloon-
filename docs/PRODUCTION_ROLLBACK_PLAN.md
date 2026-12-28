# Fresh Salon — Pre-Cutover Backup & Rollback Plan (`freshsaloon.in`)

## 1. Current Live Deployment Snapshot (Captured Prior to Cutover)

- **Cloudflare Account**: `Bilalsalmani9897@gmail.com's Account` (`55c2745ba1e64dd9aa03901027b1e3d2`)
- **Cloudflare Zone**: `freshsaloon.in` (`51307f0912bdac8408a79d8b86e0620d`)
- **Current Serving Worker**: `fresh-unisex-saloon`
  - **Custom Domain**: `freshsaloon.in`
  - **`workers.dev` Preview**: `fresh-unisex-saloon.bilalsalmani9897.workers.dev`
  - **GitHub Source**: `bilal9897/Fresh-unisex-saloon-` (`main` branch, `bun run build`, `npx wrangler deploy`)
- **WWW Record**: `www.freshsaloon.in` -> `CNAME` `freshsaloon.pages.dev` (Proxied)
- **Verified Search Console TXT**: `google-site-verification=HwchgOWCpx7695nOWeCBOdVBY78NOJsbo4fdOav5Jsw` (do NOT remove during rollback!)
- **Local HTML/SEO/Asset Backup Archive**: `E:\FreshSaloon_Legacy_Live_Backup\` (live responses captured from `https://freshsaloon.in/`)

> **IMPORTANT**: Never delete `fresh-unisex-saloon` or `freshsaloon.pages.dev` until the new SSR Worker (`fresh-salon-prod`) has run in production for at least 14 days without incident. Keep the old Worker intact so instant 1-step rollback remains possible.

---

## 2. Production Cutover Architecture (`fresh-salon-prod`)

- Dedicated Worker: `fresh-salon-prod` (separate from `fresh-salon-staging` and completely separate from any Apsara Salon resources)
- Dedicated D1 Database: `fresh-salon-prod-db`
- Env vars:
  - `SITE_ENV = "production"` (enables indexation in `/robots.txt` & removes `X-Robots-Tag: noindex`)
  - `NEXT_PUBLIC_SITE_URL = "https://freshsaloon.in"`
  - `PRODUCTION_DOMAIN = "freshsaloon.in"`
  - `DOMAIN_MIGRATION_REDIRECTS_ENABLED = "false"`
  - `ADMIN_ALLOWED_EMAILS = "freshsaloon9257@gmail.com,bilalsalmani9897@gmail.com"`

---

## 3. Instant Rollback Procedure (< 30 Seconds)

If any issue occurs after binding `freshsaloon.in` to `fresh-salon-prod`:

### Option A — Cloudflare Dashboard UI (Fastest, Zero CLI)
1. Open **Cloudflare Dashboard -> `Bilalsalmani9897@gmail.com's Account` -> Workers & Pages**.
2. Open **`fresh-salon-prod` -> Settings -> Domains & Routes** and **Remove** custom domain `freshsaloon.in`.
3. Open the preserved original Worker **`fresh-unisex-saloon` -> Settings -> Domains & Routes -> Add -> Custom Domain** -> `freshsaloon.in`.
4. SSL and traffic immediately revert to `fresh-unisex-saloon` with zero DNS propagation delay.

### Option B — Database Rollback Inside `fresh-salon-prod`
- Restore a clean pre-change CMS snapshot inside **`/admin` -> Security & Backups -> Restore Snapshot JSON**, or export/import D1 via `wrangler d1 export`.
