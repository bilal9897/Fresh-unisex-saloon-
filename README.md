# Fresh Salon & Fresh Unisex Saloon — Website & CMS Platform

Full-stack SSR grooming and salon platform for **Fresh Salon** / **Fresh Unisex Saloon** (Balmatta Road, Hampankatta, Mangalore), engineered for Cloudflare Workers, D1, R2, and Google OAuth/APIs.

## Key Capabilities

- **Public SSR Storefront (`/`, `/services`, `/services/[slug]`, `/gallery`, `/contact`, `/privacy`, `/404`)**:
  - Preserves the dark glassmorphic editorial aesthetic with fluid typography, Aura backdrop, before/after comparison slider, reels/photo lightbox, and interactive booking modal.
  - Powered dynamically by Cloudflare D1 with safe fallback and instant tag cache revalidation upon CMS publish.
  - Structured LocalBusiness (`HairSalon`), `Service`, `Offer`, and `BreadcrumbList` JSON-LD bound to `https://freshsalon.in`.
- **Matte iOS-Style Admin CMS (`/admin`)**:
  - Google Sign-In restricted to active allowlisted emails (`freshsaloon9257@gmail.com` seeded as `admin`) with HTTP-only HMAC sessions, CSRF tokens, RBAC (`admin` / `staff`), and audit logging.
  - **Services & Packages Manager**: Full CRUD, categories, discounts/starting prices, publish toggle, reordering, and live preview.
  - **Gallery & Before/After Manager**: Photo/video uploads to R2 with client-side WebP/AVIF optimization, file validation, categories, alt-text management, and before/after pairs.
  - **Offers Manager**: Promo pricing, start/expiry automation, and homepage banner toggles.
  - **Bookings Manager**: Spam-protected booking capture, duplicate guard, rate limiting, status workflow (`pending` -> `confirmed` -> `completed` -> `cancelled`), and 1-click WhatsApp confirmation.
  - **Google Business Profile Manager**: Explicit `Website Only` / `GBP Only` / `Website + GBP` controls, preview & confirmation before external updates, sync logs, and honest connection status.
  - **Settings, Local SEO & Redirects**: Editable business hours (Daily `8:30 AM – 9:00 PM` + holiday hours), team members, per-route SEO/OG tags, and 301/302 rules.
  - **Security & Backups**: Allowlist/RBAC editor and sanitized JSON export/restore.

## Documentation

- [Deployment & Local Dev Guide](./docs/DEPLOYMENT.md)
- [Google OAuth 2.0, GA4, GSC & GBP Setup](./docs/GOOGLE_OAUTH_AND_API_SETUP.md)
- [301 Domain Migration Plan (`freshsaloon.in` -> `freshsalon.in`)](./docs/REDIRECT_MIGRATION_PLAN.md)
- [Environment Variables Template](./.env.example)
