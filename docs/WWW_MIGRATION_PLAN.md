# `www.freshsaloon.in` Safe Migration & 301 Redirect Plan

> **SAFETY NOTICE**: Do **not** alter `www.freshsaloon.in` DNS or custom domain bindings without explicit owner approval.

---

## 1. Current State Observed

- **`freshsaloon.in` (Apex)**: Connected as Custom Domain to production Worker **`fresh-salon-prod`** (`Bilalsalmani9897@gmail.com` account `55c2745ba1e64dd9aa03901027b1e3d2`).
- **`www.freshsaloon.in` (Subdomain)**: `CNAME -> freshsaloon.pages.dev` (Proxied in Cloudflare Zone `51307f0912bdac8408a79d8b86e0620d`), currently still serving the legacy Cloudflare Pages deployment.

---

## 2. Already Built Into `src/worker.ts`

`E:\Fresh-Salon\src\worker.ts` already enforces one-hop path- and query-preserving **`301 Moved Permanently`** canonicalization whenever `www.freshsaloon.in` hits the `fresh-salon-prod` Worker:

```ts
if (isProdSite && (hostname === `www.${prodDomain}` || url.protocol === 'http:')) {
  return Response.redirect(`https://${prodDomain}${url.pathname}${url.search}`, 301);
}
```

Example redirects once `www.freshsaloon.in` is attached to `fresh-salon-prod`:
- `https://www.freshsaloon.in/` -> `https://freshsaloon.in/` (`301`)
- `https://www.freshsaloon.in/services?cat=haircuts` -> `https://freshsaloon.in/services?cat=haircuts` (`301`)
- `https://www.freshsaloon.in/gallery` -> `https://freshsaloon.in/gallery` (`301`)

---

## 3. Cutover Steps (Execute Only Upon Owner Approval)

1. In Cloudflare Dashboard -> `Bilalsalmani9897@gmail.com` -> Zone `freshsaloon.in` (`51307f0912bdac8408a79d8b86e0620d`) -> **DNS -> Records**:
   - Note the existing `www` CNAME (`freshsaloon.pages.dev`) for instant rollback.
   - Delete or update the legacy `www` CNAME record so Cloudflare Worker Custom Domain can attach cleanly.
2. Add `{ pattern = "www.freshsaloon.in", custom_domain = true }` to `routes` in `wrangler.production.toml` (or add `www.freshsaloon.in` under **Workers & Pages -> `fresh-salon-prod` -> Settings -> Domains & Routes**).
3. Keep Cloudflare Pages project `freshsaloon` (`freshsaloon.pages.dev`) intact for 14+ days so rollback only requires restoring `CNAME www -> freshsaloon.pages.dev`.
4. Verify with `curl -I "https://www.freshsaloon.in/services?utm_source=test"` -> expects `HTTP/2 301` and `Location: https://freshsaloon.in/services?utm_source=test`.
