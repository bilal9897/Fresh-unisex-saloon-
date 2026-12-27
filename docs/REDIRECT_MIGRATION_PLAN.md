# Fresh Salon — 301 Domain Migration Plan (`freshsaloon.in` -> `freshsalon.in`)

> **CRITICAL SAFETY STATUS: INACTIVE / PREPARED ONLY**
> Do **not** modify DNS records on `freshsaloon.in` or activate domain-level 301 redirects until the staging deployment on `freshsalon.in` has been tested and explicitly approved by the owner.

## 1. Domain Mapping Overview

| Role | Domain | Status |
| :--- | :--- | :--- |
| Legacy Live Site | `https://freshsaloon.in` (double `o`) | Active — untouched |
| New Canonical Target | `https://freshsalon.in` (single `o`) | Prepared in canonical tags, JSON-LD, sitemap, and OG metadata |
| Migration Redirect Switch | `DOMAIN_MIGRATION_REDIRECTS_ENABLED = "false"` in `wrangler.toml` + `is_active = 0` in D1 `redirects` | Inactive until explicit approval |

---

## 2. Page-to-Page 301 Redirect Matrix

All legacy URLs preserve query parameters (`QSA` / preserve query string) and enforce HTTPS + non-`www` canonical host (`https://freshsalon.in`).

| Legacy URL (`freshsaloon.in`) | New Canonical URL (`freshsalon.in`) | HTTP Status | Purpose / SEO Rationale |
| :--- | :--- | :---: | :--- |
| `https://freshsaloon.in/` | `https://freshsalon.in/` | `301` | Homepage & primary LocalBusiness authority transfer |
| `https://www.freshsaloon.in/*` | `https://freshsalon.in/$1` | `301` | Consolidate legacy `www` traffic directly in one hop |
| `https://www.freshsalon.in/*` | `https://freshsalon.in/$1` | `301` | Canonicalize new domain `www` -> apex |
| `https://freshsaloon.in/services` | `https://freshsalon.in/services` | `301` | Main services & pricing catalog |
| `https://freshsaloon.in/services/` | `https://freshsalon.in/services` | `301` | Trailing slash normalization |
| `https://freshsaloon.in/gallery` | `https://freshsalon.in/gallery` | `301` | Portfolio photos, reels & before/after comparisons |
| `https://freshsaloon.in/gallery/` | `https://freshsalon.in/gallery` | `301` | Trailing slash normalization |
| `https://freshsaloon.in/contact` | `https://freshsalon.in/contact` | `301` | Address, map, daily hours & booking contact |
| `https://freshsaloon.in/privacy` | `https://freshsalon.in/privacy` | `301` | Privacy policy & consent page |
| `https://freshsaloon.in/services#<hash>` | `https://freshsalon.in/services` | `301` | Category hash URLs transfer page equity to `/services` |
| `https://freshsaloon.in/*` (unmatched legacy path) | `https://freshsalon.in/` | `301` | Catch-all fallback after specific path rules |

Additional category landing pages on the new site (indexable and included in `/sitemap.xml`):
- `https://freshsalon.in/services/haircuts`
- `https://freshsalon.in/services/shaving`
- `https://freshsalon.in/services/hair-treatments`
- `https://freshsalon.in/services/face-skin`
- `https://freshsalon.in/services/massage`

Additional CMS-editable 301 rules pre-seeded in `migrations/0002_seed_fresh_salon.sql` with `is_active = 0`:
- `/services.html` -> `/services` (`301`)
- `/gallery.html` -> `/gallery` (`301`)
- `/index.html` -> `/` (`301`)

---

## 3. Cutover Execution Steps (Execute Only Upon Explicit Owner Approval)

### Step A: Prepare Target Production DNS & Custom Domain
1. Verify all public pages, D1 database seed/custom edits, R2 media, OAuth login, and HTTPS certificates on `https://freshsalon.in`.
2. Switch `SITE_ENV = "production"` in production Wrangler environment (removes `X-Robots-Tag: noindex, nofollow` and enables indexing in `/robots.txt`).
3. Bind custom domain `freshsalon.in` and `www.freshsalon.in` (redirect `www` -> apex) to the Fresh Salon Cloudflare Worker.

### Step B: Enable Old-Domain -> New-Domain 301 Redirects
In Cloudflare Dashboard for the `freshsaloon.in` zone (or Bulk Redirects):
1. Configure a **Single Redirect Rule / Bulk Redirect List** matching `(http.host eq "freshsaloon.in" or http.host eq "www.freshsaloon.in")`:
   - Static/Specific path mappings above first (`/services` -> `https://freshsalon.in/services`, `/gallery` -> `https://freshsalon.in/gallery`, `/contact` -> `https://freshsalon.in/contact`, `/privacy` -> `https://freshsalon.in/privacy`).
   - Wildcard path preservation rule: `concat("https://freshsalon.in", http.request.uri.path)` with status code `301` and **Preserve query string** enabled.
2. In Fresh Salon Admin CMS (`/admin` -> **Settings & SEO** -> **Redirect Manager**), activate any legacy internal path rules (`/services.html`, `/gallery.html`, `/index.html`).
3. If `freshsaloon.in` ever hits the same Worker during cutover, set `DOMAIN_MIGRATION_REDIRECTS_ENABLED = "true"` in `wrangler.toml` / Worker vars so the Worker returns permanent `301` responses in one hop.

### Step C: Post-Migration SEO & Analytics Verification
1. Verify 1-hop `301 Moved Permanently` with `curl -I https://freshsaloon.in/services` -> `Location: https://freshsalon.in/services` (`HTTP/2 200` at destination).
2. In **Google Search Console**, open the `freshsaloon.in` property -> **Settings -> Change of Address** -> select `https://freshsalon.in`.
3. Submit `https://freshsalon.in/sitemap.xml` inside the `freshsalon.in` Search Console property.
4. Update the Website URI in **Google Business Profile** to `https://freshsalon.in` (via Admin CMS GBP Manager or directly in GBP Dashboard).
5. Keep 301 redirects active on `freshsaloon.in` for at least **12 months** (preferably permanently while retaining domain ownership).
