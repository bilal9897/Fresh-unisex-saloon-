-- Fresh Salon (https://freshsalon.in) — Initial D1 Schema
-- All queries must use parameterized bindings. Never store plaintext secrets.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS site_settings (
  id TEXT PRIMARY KEY,
  brand_name TEXT NOT NULL,
  sub_brand_name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  headline TEXT NOT NULL,
  subheadline TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  address_line TEXT NOT NULL,
  landmark TEXT NOT NULL,
  locality TEXT NOT NULL,
  region TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'IN',
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  maps_embed_url TEXT NOT NULL,
  maps_place_url TEXT NOT NULL,
  google_review_url TEXT NOT NULL,
  instagram_handle TEXT NOT NULL,
  instagram_url TEXT NOT NULL,
  opening_time TEXT NOT NULL,
  closing_time TEXT NOT NULL,
  hours_display TEXT NOT NULL,
  special_hours_json TEXT NOT NULL DEFAULT '[]',
  about_eyebrow TEXT NOT NULL,
  about_heading TEXT NOT NULL,
  about_summary TEXT NOT NULL,
  experience_stat TEXT NOT NULL,
  milestone_stat TEXT NOT NULL,
  team_stat TEXT NOT NULL,
  team_members_json TEXT NOT NULL DEFAULT '[]',
  reviews_summary_json TEXT NOT NULL DEFAULT '{}',
  hero_video_url TEXT NOT NULL,
  hero_desktop_image TEXT NOT NULL,
  hero_mobile_image TEXT NOT NULL,
  hero_placeholder_image TEXT NOT NULL,
  logo_url TEXT NOT NULL,
  og_image_url TEXT NOT NULL,
  booking_time_slots_json TEXT NOT NULL DEFAULT '[]',
  content_version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS seo_pages (
  route_path TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  meta_description TEXT NOT NULL,
  og_title TEXT NOT NULL DEFAULT '',
  og_description TEXT NOT NULL DEFAULT '',
  og_image TEXT NOT NULL DEFAULT '',
  canonical_path TEXT NOT NULL,
  noindex INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS service_categories (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  intro_text TEXT NOT NULL DEFAULT '',
  suitable_for TEXT NOT NULL DEFAULT '',
  expectation_text TEXT NOT NULL DEFAULT '',
  aftercare_text TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '/images/gallery/new-gallery-1.webp',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES service_categories(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_inr INTEGER NOT NULL,
  original_price_inr INTEGER,
  price_display TEXT NOT NULL DEFAULT '',
  duration_minutes INTEGER,
  is_popular INTEGER NOT NULL DEFAULT 0,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  image_url TEXT NOT NULL DEFAULT '',
  features_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_services_category ON services(category_id, sort_order);

CREATE TABLE IF NOT EXISTS packages (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  badge TEXT NOT NULL DEFAULT 'BEST VALUE',
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_inr INTEGER NOT NULL,
  original_price_inr INTEGER,
  savings_text TEXT NOT NULL DEFAULT '',
  duration_minutes INTEGER,
  includes_json TEXT NOT NULL DEFAULT '[]',
  image_url TEXT NOT NULL DEFAULT '/images/gallery/new-gallery-2.webp',
  is_published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS offers (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT 'LIMITED OFFER',
  discount_text TEXT NOT NULL DEFAULT '',
  promo_code TEXT NOT NULL DEFAULT '',
  original_price_inr INTEGER,
  offer_price_inr INTEGER,
  starts_at TEXT,
  expires_at TEXT,
  show_homepage_banner INTEGER NOT NULL DEFAULT 1,
  is_published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS gallery_items (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  media_type TEXT NOT NULL CHECK(media_type IN ('photo', 'video')),
  category TEXT NOT NULL DEFAULT 'Hair & Styling',
  description TEXT NOT NULL DEFAULT '',
  media_url TEXT NOT NULL,
  poster_url TEXT NOT NULL DEFAULT '',
  alt_text TEXT NOT NULL DEFAULT '',
  r2_key TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL DEFAULT '',
  file_size INTEGER NOT NULL DEFAULT 0,
  width INTEGER,
  height INTEGER,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS before_after_pairs (
  id TEXT PRIMARY KEY,
  pair_number TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Transformation',
  description TEXT NOT NULL DEFAULT '',
  before_url TEXT NOT NULL,
  after_url TEXT NOT NULL,
  before_alt TEXT NOT NULL,
  after_alt TEXT NOT NULL,
  before_r2_key TEXT NOT NULL DEFAULT '',
  after_r2_key TEXT NOT NULL DEFAULT '',
  is_published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  service_id TEXT,
  service_name TEXT NOT NULL,
  preferred_date TEXT NOT NULL,
  preferred_time TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'website_modal',
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  ip_hash TEXT NOT NULL DEFAULT '',
  dedupe_key TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_bookings_status_date ON bookings(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_dedupe ON bookings(dedupe_key, created_at DESC);

CREATE TABLE IF NOT EXISTS admin_users (
  email TEXT PRIMARY KEY,
  display_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK(role IN ('admin', 'staff')),
  permissions_json TEXT NOT NULL DEFAULT '["manage_services","manage_gallery","manage_offers","manage_bookings"]',
  is_active INTEGER NOT NULL DEFAULT 1,
  last_login_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL REFERENCES admin_users(email) ON DELETE CASCADE,
  role TEXT NOT NULL,
  permissions_json TEXT NOT NULL,
  csrf_token TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  ip_hash TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions(expires_at);

CREATE TABLE IF NOT EXISTS oauth_tokens (
  provider TEXT PRIMARY KEY,
  account_email TEXT NOT NULL DEFAULT '',
  access_token_enc TEXT NOT NULL DEFAULT '',
  refresh_token_enc TEXT NOT NULL DEFAULT '',
  scopes TEXT NOT NULL DEFAULT '',
  expires_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS gbp_connections (
  id TEXT PRIMARY KEY,
  account_name TEXT NOT NULL DEFAULT '',
  location_name TEXT NOT NULL DEFAULT '',
  location_title TEXT NOT NULL DEFAULT '',
  sync_mode TEXT NOT NULL DEFAULT 'website_only',
  connection_status TEXT NOT NULL DEFAULT 'disconnected',
  last_sync_at TEXT,
  last_error TEXT NOT NULL DEFAULT '',
  metadata_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS gbp_sync_logs (
  id TEXT PRIMARY KEY,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL DEFAULT '',
  sync_mode TEXT NOT NULL,
  status TEXT NOT NULL,
  request_summary TEXT NOT NULL DEFAULT '',
  response_summary TEXT NOT NULL DEFAULT '',
  error_message TEXT NOT NULL DEFAULT '',
  actor_email TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  event_name TEXT NOT NULL,
  page_path TEXT NOT NULL DEFAULT '/',
  source TEXT NOT NULL DEFAULT '',
  service_id TEXT NOT NULL DEFAULT '',
  metadata_json TEXT NOT NULL DEFAULT '{}',
  session_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_analytics_event_time ON analytics_events(event_name, created_at DESC);

CREATE TABLE IF NOT EXISTS redirects (
  id TEXT PRIMARY KEY,
  source_path TEXT NOT NULL UNIQUE,
  target_url TEXT NOT NULL,
  status_code INTEGER NOT NULL DEFAULT 301 CHECK(status_code IN (301, 302)),
  is_active INTEGER NOT NULL DEFAULT 1,
  hits INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_email TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL DEFAULT '',
  details_json TEXT NOT NULL DEFAULT '{}',
  ip_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 1,
  window_start INTEGER NOT NULL
);
