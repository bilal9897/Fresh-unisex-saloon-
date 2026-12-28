# Google OAuth 2.0, GA4, Search Console & Business Profile Setup Guide

This project never reuses credentials, properties, or tokens from any other website. Follow these steps inside a **dedicated Google Cloud project for Fresh Salon**.

---

## 1. Create Dedicated Fresh Salon Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/) signed in with `freshsaloon9257@gmail.com`.
2. Create a new project named **Fresh Salon Website & CMS**.
3. Enable the following APIs under **APIs & Services -> Library**:
   - **Google Analytics Data API** (`analyticsdata.googleapis.com`)
   - **Google Search Console API** (`searchconsole.googleapis.com`)
   - *(Optional, after Google approval)* **Google Business Profile APIs**:
     - Business Profile Business Information API (`mybusinessbusinessinformation.googleapis.com`)
     - My Business Account Management API (`mybusinessaccountmanagement.googleapis.com`)
     - Business Profile Performance API (`businessprofileperformance.googleapis.com`)

---

## 2. Configure OAuth Consent Screen & Web Application Credentials

1. Navigate to **Google Auth Platform / OAuth consent screen**:
   - User Type: **External** (or Internal if using Google Workspace; keep Testing with `freshsaloon9257@gmail.com` as test user until verified for GBP scopes).
   - App Name: `Fresh Salon Admin CMS`
   - Support Email: `freshsaloon9257@gmail.com`
   - Authorized Domains: `freshsaloon.in` (and `workers.dev` staging subdomain; add `freshsalon.in` only after future purchase)
2. Create **OAuth 2.0 Client ID -> Web Application**:
   - **Authorized JavaScript origins**:
     - `http://localhost:3000` (local development)
     - `https://fresh-salon-staging.b2058900.workers.dev` (staging, update if subdomain differs)
     - `https://freshsaloon.in` (current production domain)
   - **Authorized redirect URIs**:
     - `http://localhost:3000/api/auth/google/callback`
     - `https://fresh-salon-staging.b2058900.workers.dev/api/auth/google/callback`
     - `https://freshsaloon.in/api/auth/google/callback`
3. Copy **Client ID** and **Client Secret** and store them as **Cloudflare Worker Secrets** (or `.env.local` locally — never commit to Git):
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `GOOGLE_REDIRECT_URI`

---

## 3. Admin Sign-In Allowlist & Session Security

- Primary admin allowlisted email: `freshsaloon9257@gmail.com` (seeded in `migrations/0002_seed_fresh_salon.sql` with `admin` role).
- Optional backup env allowlist: `ADMIN_ALLOWED_EMAILS=freshsaloon9257@gmail.com`.
- Required cryptographic secrets (generate 64-char hex via `openssl rand -hex 32`):
  - `SESSION_SECRET` — signs HTTP-only `fresh_admin_session` cookies & session state.
  - `OAUTH_ENCRYPTION_KEY` — AES-GCM encrypts stored Google integration OAuth access & refresh tokens inside D1 (`oauth_tokens`).
- **Role-Based Access Control**:
  - `admin` has full access including `/admin` Security tab (user allowlist management & JSON backup/restore).
  - `staff` accounts can be added only by an `admin` inside **Admin -> Security & Backups** with granular permissions (`manage_services`, `manage_gallery`, `manage_offers`, `manage_bookings`, `manage_settings`, `manage_seo`, `manage_gbp`).
  - Public registration is completely disabled.

---

## 4. Google Analytics 4, Tag Manager & Microsoft Clarity

Create dedicated Fresh Salon properties (do not reuse properties from other salons):
1. **Google Tag Manager**: Create container for `freshsaloon.in` -> set `NEXT_PUBLIC_GTM_ID=GTM-XXXXXXX`.
2. **Google Analytics 4**: Create property for `freshsaloon.in` ->
   - Set Measurement ID `NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX` (public).
   - Mark `whatsapp_click`, `call_click`, `booking_click`, `directions_click`, `review_click`, `generate_lead`, and `offer_click` as **Key Events** in GA4.
   - Set numeric Property ID `GA4_PROPERTY_ID=123456789` (server secret/var) for the `/admin` overview analytics panel.
3. **Consent Mode v2**: Already integrated in `components/analytics/CookieConsentBanner.tsx` and `AnalyticsBootstrap.tsx`:
   - `analytics_storage`, `ad_storage`, `ad_user_data`, and `ad_personalization` default to `denied`.
   - `wait_for_update: 500`, `ads_data_redaction: true`.
   - Updates to `granted` only upon explicit consent choice, stored in `localStorage` with revoke support in the footer (`Privacy & Cookie Settings`).
   - PII masking enabled (`clarity("mask")` and zero phone/customer name values sent to analytics events).
4. **Microsoft Clarity** *(optional)*: Create Fresh Salon Clarity project -> set `NEXT_PUBLIC_CLARITY_ID`.
5. **Google Search Console**:
   - Verify `https://freshsaloon.in` domain / URL prefix.
   - Optionally set `NEXT_PUBLIC_GSC_VERIFICATION` for HTML meta verification or verify via DNS TXT.
   - Set `GSC_SITE_URL=https://freshsaloon.in/` (or `sc-domain:freshsaloon.in`) for Admin Dashboard Search Console reporting.
   - Link Search Console with the Fresh Salon GA4 property under **GA4 Admin -> Product Links -> Search Console Links**.

---

## 5. Google Business Profile (GBP) API Approval & Controls

Google restricts access to `https://www.googleapis.com/auth/business.manage`:
1. Request **Business Profile API Access** from Google using your Fresh Salon Google Cloud Project Number.
2. Once approved, set server environment variables:
   - `GBP_ACCOUNT_ID=<numeric-account-id>`
   - `GBP_LOCATION_ID=<numeric-location-id>`
3. In `/admin`, click **Authorize Google APIs** to grant OAuth consent including `business.manage`, `analytics.readonly`, and `webmasters.readonly`.
4. **Sync Modes in `/admin` -> Google Business**:
   - `Website Only` (default): Website CMS edits never touch Google Business Profile.
   - `GBP Only`: Pushes explicitly previewed & confirmed updates only to GBP.
   - `Website + GBP`: Saves website CMS and synchronizes supported fields/posts/reviews with GBP.
5. Every external GBP mutation requires explicit confirmation (`confirmExternalChange: true`), never deletes photos automatically, and logs every request/response in `gbp_sync_logs`.
6. When GBP API approval or credentials are unavailable, `/admin` clearly reports the actual disconnected status and missing variable/scope without fabricating data.
