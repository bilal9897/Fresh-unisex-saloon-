import { cache } from 'react';
import { analyticsWindow, makeActivityDays, type AnalyticsPeriod } from './admin-analytics';
import { revalidatePath } from 'next/cache';
import { getDb } from './env';
import {
  FALLBACK_CATEGORIES,
  FALLBACK_GALLERY,
  FALLBACK_SEO_PAGES,
  FALLBACK_SERVICES,
  FALLBACK_SITE_SETTINGS,
} from './seed-fallback';
import {
  AdminUserRecord,
  AuditLogRecord,
  BeforeAfterRecord,
  BookingRecord,
  GalleryRecord,
  GbpConnectionRecord,
  GbpSyncLogRecord,
  OfferRecord,
  PackageRecord,
  RedirectRecord,
  ReviewsSummary,
  SeoPageRecord,
  ServiceCategoryRecord,
  ServiceRecord,
  SiteSettings,
  SpecialHourEntry,
  TeamMemberEntry,
} from './types';

function safeJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapSiteSettings(row: Record<string, unknown>): SiteSettings {
  return {
    id: String(row.id ?? 'default'),
    brandName: String(row.brand_name ?? FALLBACK_SITE_SETTINGS.brandName),
    subBrandName: String(row.sub_brand_name ?? FALLBACK_SITE_SETTINGS.subBrandName),
    tagline: String(row.tagline ?? FALLBACK_SITE_SETTINGS.tagline),
    headline: String(row.headline ?? FALLBACK_SITE_SETTINGS.headline),
    subheadline: String(row.subheadline ?? FALLBACK_SITE_SETTINGS.subheadline),
    phone: String(row.phone ?? FALLBACK_SITE_SETTINGS.phone),
    whatsappNumber: String(row.whatsapp_number ?? FALLBACK_SITE_SETTINGS.whatsappNumber),
    email: String(row.email ?? ''),
    addressLine: String(row.address_line ?? FALLBACK_SITE_SETTINGS.addressLine),
    landmark: String(row.landmark ?? FALLBACK_SITE_SETTINGS.landmark),
    locality: String(row.locality ?? FALLBACK_SITE_SETTINGS.locality),
    region: String(row.region ?? FALLBACK_SITE_SETTINGS.region),
    postalCode: String(row.postal_code ?? FALLBACK_SITE_SETTINGS.postalCode),
    country: String(row.country ?? 'IN'),
    latitude: Number(row.latitude ?? FALLBACK_SITE_SETTINGS.latitude),
    longitude: Number(row.longitude ?? FALLBACK_SITE_SETTINGS.longitude),
    mapsEmbedUrl: String(row.maps_embed_url ?? FALLBACK_SITE_SETTINGS.mapsEmbedUrl),
    mapsPlaceUrl: String(row.maps_place_url ?? FALLBACK_SITE_SETTINGS.mapsPlaceUrl),
    googleReviewUrl: String(row.google_review_url ?? FALLBACK_SITE_SETTINGS.googleReviewUrl),
    instagramHandle: String(row.instagram_handle ?? FALLBACK_SITE_SETTINGS.instagramHandle),
    instagramUrl: String(row.instagram_url ?? FALLBACK_SITE_SETTINGS.instagramUrl),
    openingTime: String(row.opening_time ?? FALLBACK_SITE_SETTINGS.openingTime),
    closingTime: String(row.closing_time ?? FALLBACK_SITE_SETTINGS.closingTime),
    hoursDisplay: String(row.hours_display ?? FALLBACK_SITE_SETTINGS.hoursDisplay),
    specialHours: safeJson<SpecialHourEntry[]>(String(row.special_hours_json ?? '[]'), []),
    aboutEyebrow: String(row.about_eyebrow ?? FALLBACK_SITE_SETTINGS.aboutEyebrow),
    aboutHeading: String(row.about_heading ?? FALLBACK_SITE_SETTINGS.aboutHeading),
    aboutSummary: String(row.about_summary ?? FALLBACK_SITE_SETTINGS.aboutSummary),
    experienceStat: String(row.experience_stat ?? FALLBACK_SITE_SETTINGS.experienceStat),
    milestoneStat: String(row.milestone_stat ?? FALLBACK_SITE_SETTINGS.milestoneStat),
    teamStat: String(row.team_stat ?? FALLBACK_SITE_SETTINGS.teamStat),
    teamMembers: safeJson<TeamMemberEntry[]>(String(row.team_members_json ?? '[]'), []),
    reviewsSummary: safeJson<ReviewsSummary>(
      String(row.reviews_summary_json ?? '{}'),
      FALLBACK_SITE_SETTINGS.reviewsSummary
    ),
    heroVideoUrl: String(row.hero_video_url ?? FALLBACK_SITE_SETTINGS.heroVideoUrl),
    heroDesktopImage: String(row.hero_desktop_image ?? FALLBACK_SITE_SETTINGS.heroDesktopImage),
    heroMobileImage: String(row.hero_mobile_image ?? FALLBACK_SITE_SETTINGS.heroMobileImage),
    heroPlaceholderImage: String(
      row.hero_placeholder_image ?? FALLBACK_SITE_SETTINGS.heroPlaceholderImage
    ),
    logoUrl: String(row.logo_url ?? FALLBACK_SITE_SETTINGS.logoUrl),
    ogImageUrl: String(row.og_image_url ?? FALLBACK_SITE_SETTINGS.ogImageUrl),
    bookingTimeSlots: safeJson<string[]>(
      String(row.booking_time_slots_json ?? '[]'),
      FALLBACK_SITE_SETTINGS.bookingTimeSlots
    ),
    contentVersion: Number(row.content_version ?? 1),
    updatedAt: String(row.updated_at ?? FALLBACK_SITE_SETTINGS.updatedAt),
  };
}

function mapCategory(row: Record<string, unknown>): ServiceCategoryRecord {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    subtitle: String(row.subtitle ?? ''),
    badge: String(row.badge ?? ''),
    sortOrder: Number(row.sort_order ?? 0),
    isPublished: Number(row.is_published ?? 1) === 1,
    seoTitle: String(row.seo_title ?? ''),
    seoDescription: String(row.seo_description ?? ''),
    introText: String(row.intro_text ?? ''),
    suitableFor: String(row.suitable_for ?? ''),
    expectationText: String(row.expectation_text ?? ''),
    aftercareText: String(row.aftercare_text ?? ''),
    imageUrl: String(row.image_url ?? '/images/gallery/new-gallery-1.webp'),
  };
}

function mapService(row: Record<string, unknown>): ServiceRecord {
  const priceInr = Number(row.price_inr ?? 0);
  return {
    id: String(row.id),
    categoryId: String(row.category_id),
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description ?? ''),
    priceInr,
    originalPriceInr: row.original_price_inr != null ? Number(row.original_price_inr) : null,
    priceDisplay: String(row.price_display || `₹${priceInr.toLocaleString('en-IN')}`),
    durationMinutes: row.duration_minutes != null ? Number(row.duration_minutes) : null,
    isPopular: Number(row.is_popular ?? 0) === 1,
    isFeatured: Number(row.is_featured ?? 0) === 1,
    isPublished: Number(row.is_published ?? 1) === 1,
    sortOrder: Number(row.sort_order ?? 0),
    imageUrl: String(row.image_url ?? ''),
    features: safeJson<string[]>(String(row.features_json ?? '[]'), []),
  };
}

function mapPackage(row: Record<string, unknown>): PackageRecord {
  return {
    id: String(row.id),
    slug: String(row.slug),
    badge: String(row.badge ?? 'BEST VALUE'),
    name: String(row.name),
    description: String(row.description ?? ''),
    priceInr: Number(row.price_inr ?? 0),
    originalPriceInr: row.original_price_inr != null ? Number(row.original_price_inr) : null,
    savingsText: String(row.savings_text ?? ''),
    durationMinutes: row.duration_minutes != null ? Number(row.duration_minutes) : null,
    includes: safeJson<string[]>(String(row.includes_json ?? '[]'), []),
    imageUrl: String(row.image_url ?? ''),
    isPublished: Number(row.is_published ?? 1) === 1,
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapOffer(row: Record<string, unknown>): OfferRecord {
  return {
    id: String(row.id),
    title: String(row.title),
    subtitle: String(row.subtitle ?? ''),
    badge: String(row.badge ?? 'LIMITED OFFER'),
    discountText: String(row.discount_text ?? ''),
    promoCode: String(row.promo_code ?? ''),
    originalPriceInr: row.original_price_inr != null ? Number(row.original_price_inr) : null,
    offerPriceInr: row.offer_price_inr != null ? Number(row.offer_price_inr) : null,
    startsAt: row.starts_at ? String(row.starts_at) : null,
    expiresAt: row.expires_at ? String(row.expires_at) : null,
    showHomepageBanner: Number(row.show_homepage_banner ?? 1) === 1,
    isPublished: Number(row.is_published ?? 1) === 1,
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapGalleryItem(row: Record<string, unknown>): GalleryRecord {
  return {
    id: String(row.id),
    title: String(row.title),
    mediaType: row.media_type === 'video' ? 'video' : 'photo',
    category: String(row.category ?? 'Haircuts'),
    description: String(row.description ?? ''),
    mediaUrl: String(row.media_url),
    posterUrl: String(row.poster_url ?? ''),
    altText: String(row.alt_text ?? row.title),
    r2Key: String(row.r2_key ?? ''),
    mimeType: String(row.mime_type ?? ''),
    fileSize: Number(row.file_size ?? 0),
    width: row.width != null ? Number(row.width) : null,
    height: row.height != null ? Number(row.height) : null,
    isFeatured: Number(row.is_featured ?? 0) === 1,
    isPublished: Number(row.is_published ?? 1) === 1,
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapBeforeAfter(row: Record<string, unknown>): BeforeAfterRecord {
  return {
    id: String(row.id),
    pairNumber: String(row.pair_number),
    title: String(row.title),
    category: String(row.category ?? 'Transformation'),
    description: String(row.description ?? ''),
    beforeUrl: String(row.before_url),
    afterUrl: String(row.after_url),
    beforeAlt: String(row.before_alt),
    afterAlt: String(row.after_alt),
    beforeR2Key: String(row.before_r2_key ?? ''),
    afterR2Key: String(row.after_r2_key ?? ''),
    isPublished: Number(row.is_published ?? 1) === 1,
    sortOrder: Number(row.sort_order ?? 0),
  };
}

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const db = await getDb();
  if (!db) return FALLBACK_SITE_SETTINGS;
  try {
    const row = await db
      .prepare('SELECT * FROM site_settings WHERE id = ?')
      .bind('default')
      .first<Record<string, unknown>>();
    return row ? mapSiteSettings(row) : FALLBACK_SITE_SETTINGS;
  } catch {
    return FALLBACK_SITE_SETTINGS;
  }
});

export const getSeoPage = cache(async (routePath: string): Promise<SeoPageRecord | null> => {
  const db = await getDb();
  const fallback = FALLBACK_SEO_PAGES.find((p) => p.routePath === routePath) || null;
  if (!db) return fallback;
  try {
    const row = await db
      .prepare('SELECT * FROM seo_pages WHERE route_path = ?')
      .bind(routePath)
      .first<Record<string, unknown>>();
    if (!row) return fallback;
    return {
      routePath: String(row.route_path),
      title: String(row.title),
      metaDescription: String(row.meta_description),
      ogTitle: String(row.og_title ?? ''),
      ogDescription: String(row.og_description ?? ''),
      ogImage: String(row.og_image ?? ''),
      canonicalPath: String(row.canonical_path ?? routePath),
      noindex: Number(row.noindex ?? 0) === 1,
      updatedAt: String(row.updated_at ?? ''),
    };
  } catch {
    return fallback;
  }
});

export function isOfferCurrentlyActive(offer: OfferRecord, nowMs = Date.now()): boolean {
  if (!offer.isPublished) return false;
  if (offer.startsAt) {
    const start = Date.parse(offer.startsAt);
    if (!Number.isNaN(start) && start > nowMs) return false;
  }
  if (offer.expiresAt) {
    const end = Date.parse(offer.expiresAt);
    if (!Number.isNaN(end) && end < nowMs) return false;
  }
  return true;
}

export interface PublicSiteBundle {
  settings: SiteSettings;
  categories: ServiceCategoryRecord[];
  services: ServiceRecord[];
  packages: PackageRecord[];
  activeOffers: OfferRecord[];
  galleryItems: GalleryRecord[];
  beforeAfterPairs: BeforeAfterRecord[];
  seoPages: SeoPageRecord[];
}

export const getPublicSiteData = cache(async (): Promise<PublicSiteBundle> => {
  const db = await getDb();
  if (!db) {
    return {
      settings: FALLBACK_SITE_SETTINGS,
      categories: FALLBACK_CATEGORIES,
      services: FALLBACK_SERVICES,
      packages: [],
      activeOffers: [],
      galleryItems: FALLBACK_GALLERY,
      beforeAfterPairs: [],
      seoPages: FALLBACK_SEO_PAGES,
    };
  }

  try {
    const [settingsRow, catRes, svcRes, pkgRes, offerRes, galRes, baRes, seoRes] =
      await Promise.all([
        db.prepare('SELECT * FROM site_settings WHERE id = ?').bind('default').first<Record<string, unknown>>(),
        db.prepare('SELECT * FROM service_categories WHERE is_published = 1 ORDER BY sort_order ASC, title ASC').all<Record<string, unknown>>(),
        db.prepare('SELECT * FROM services WHERE is_published = 1 ORDER BY sort_order ASC, name ASC').all<Record<string, unknown>>(),
        db.prepare('SELECT * FROM packages WHERE is_published = 1 ORDER BY sort_order ASC, name ASC').all<Record<string, unknown>>(),
        db.prepare('SELECT * FROM offers WHERE is_published = 1 ORDER BY sort_order ASC, created_at DESC').all<Record<string, unknown>>(),
        db.prepare('SELECT * FROM gallery_items WHERE is_published = 1 ORDER BY sort_order ASC, created_at DESC').all<Record<string, unknown>>(),
        db.prepare('SELECT * FROM before_after_pairs WHERE is_published = 1 ORDER BY sort_order ASC, created_at DESC').all<Record<string, unknown>>(),
        db.prepare('SELECT * FROM seo_pages').all<Record<string, unknown>>(),
      ]);

    const allOffers = (offerRes.results ?? []).map(mapOffer);
    const nowMs = Date.now();
    const activeOffers = allOffers.filter((o) => isOfferCurrentlyActive(o, nowMs));

    const categories = (catRes.results ?? []).map(mapCategory);
    const services = (svcRes.results ?? []).map(mapService);
    const packages = (pkgRes.results ?? []).map(mapPackage);
    const galleryItems = (galRes.results ?? []).map(mapGalleryItem);
    const beforeAfterPairs = (baRes.results ?? []).map(mapBeforeAfter);
    const seoPages = (seoRes.results ?? []).map((row) => ({
      routePath: String(row.route_path),
      title: String(row.title),
      metaDescription: String(row.meta_description),
      ogTitle: String(row.og_title ?? ''),
      ogDescription: String(row.og_description ?? ''),
      ogImage: String(row.og_image ?? ''),
      canonicalPath: String(row.canonical_path ?? row.route_path),
      noindex: Number(row.noindex ?? 0) === 1,
      updatedAt: String(row.updated_at ?? ''),
    }));

    return {
      settings: settingsRow ? mapSiteSettings(settingsRow) : FALLBACK_SITE_SETTINGS,
      categories: categories.length ? categories : FALLBACK_CATEGORIES,
      services: services.length ? services : FALLBACK_SERVICES,
      packages,
      activeOffers,
      galleryItems: galleryItems.length ? galleryItems : FALLBACK_GALLERY,
      beforeAfterPairs,
      seoPages: seoPages.length ? seoPages : FALLBACK_SEO_PAGES,
    };
  } catch {
    return {
      settings: FALLBACK_SITE_SETTINGS,
      categories: FALLBACK_CATEGORIES,
      services: FALLBACK_SERVICES,
      packages: [],
      activeOffers: [],
      galleryItems: FALLBACK_GALLERY,
      beforeAfterPairs: [],
      seoPages: FALLBACK_SEO_PAGES,
    };
  }
});

export async function bumpContentVersionAndRevalidate(db: D1Database): Promise<void> {
  try {
    await db
      .prepare(
        `UPDATE site_settings SET content_version = content_version + 1, updated_at = datetime('now') WHERE id = 'default'`
      )
      .run();
  } catch {
    // Ignore if site_settings isn't seeded yet
  }
  try {
    revalidatePath('/', 'layout');
    revalidatePath('/services');
    revalidatePath('/gallery');
    revalidatePath('/contact');
    revalidatePath('/privacy');
    revalidatePath('/sitemap.xml');
  } catch {
    // revalidatePath may throw outside request context in scripts/tests
  }
}

export async function getAdminOverviewMetrics(db: D1Database, days: AnalyticsPeriod = 28) {
  const window = analyticsWindow(days);
  const [
    activityRows,
    dailyBookingsRows,
    bookingsTotalRow,
    pendingBookingsRow,
    servicesCountRow,
    activeOffersRes,
    recentAuditRes,
    gbpRow,
  ] = await Promise.all([
    db.prepare(`SELECT date(created_at, '+330 minutes') AS day, event_name, COUNT(*) AS count FROM analytics_events
      WHERE event_name IN ('page_view','whatsapp_click','call_click','directions_click','offer_click') AND created_at >= ? AND created_at < ?
      GROUP BY day, event_name`).bind(window.start, window.end).all<{ day: string; event_name: string; count: number }>(),
    db.prepare(`SELECT date(created_at, '+330 minutes') AS day, COUNT(*) AS count FROM bookings
      WHERE created_at >= ? AND created_at < ? GROUP BY day`).bind(window.start, window.end).all<{ day: string; count: number }>(),
    db.prepare(`SELECT COUNT(*) AS c FROM bookings`).first<{ c: number }>(),
    db.prepare(`SELECT COUNT(*) AS c FROM bookings WHERE status = 'pending'`).first<{ c: number }>(),
    db.prepare(`SELECT COUNT(*) AS c FROM services WHERE is_published = 1`).first<{ c: number }>(),
    db.prepare(`SELECT * FROM offers WHERE is_published = 1`).all<Record<string, unknown>>(),
    db.prepare(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 12`).all<Record<string, unknown>>(),
    db.prepare(`SELECT * FROM gbp_connections WHERE id = 'default'`).first<Record<string, unknown>>(),
  ]);

  const nowMs = Date.now();
  const activeOffersCount = (activeOffersRes.results ?? [])
    .map(mapOffer)
    .filter((o) => isOfferCurrentlyActive(o, nowMs)).length;

  const recentActivity: AuditLogRecord[] = (recentAuditRes.results ?? []).map((r) => ({
    id: String(r.id),
    actorEmail: String(r.actor_email),
    actorRole: String(r.actor_role),
    action: String(r.action),
    entityType: String(r.entity_type),
    entityId: String(r.entity_id ?? ''),
    detailsJson: String(r.details_json ?? '{}'),
    createdAt: String(r.created_at),
  }));

  const gbp: GbpConnectionRecord | null = gbpRow
    ? {
        id: String(gbpRow.id),
        accountName: String(gbpRow.account_name ?? ''),
        locationName: String(gbpRow.location_name ?? ''),
        locationTitle: String(gbpRow.location_title ?? ''),
        syncMode: (gbpRow.sync_mode as GbpConnectionRecord['syncMode']) || 'website_only',
        connectionStatus: String(gbpRow.connection_status ?? 'disconnected'),
        lastSyncAt: gbpRow.last_sync_at ? String(gbpRow.last_sync_at) : null,
        lastError: String(gbpRow.last_error ?? ''),
        metadataJson: String(gbpRow.metadata_json ?? '{}'),
      }
    : null;

  const activity = makeActivityDays(window.dates, activityRows.results ?? [], dailyBookingsRows.results ?? []);
  const sum = (key: 'pageViews' | 'whatsapp' | 'calls' | 'directions' | 'offers' | 'bookings') => activity.reduce((acc, day) => acc + day[key], 0);
  return {
    activity,
    periodDays: days,
    periodBookings: sum('bookings'),
    visitors: sum('pageViews'),
    whatsappClicks: sum('whatsapp'),
    callClicks: sum('calls'),
    directionsClicks: sum('directions'),
    offerClicks: sum('offers'),
    totalBookings: Number(bookingsTotalRow?.c ?? 0),
    pendingBookings: Number(pendingBookingsRow?.c ?? 0),
    totalServices: Number(servicesCountRow?.c ?? 0),
    activeOffers: activeOffersCount,
    recentActivity,
    gbpConnection: gbp,
  };
}

export async function getAllAdminBookings(db: D1Database): Promise<BookingRecord[]> {
  const res = await db
    .prepare('SELECT * FROM bookings ORDER BY created_at DESC LIMIT 200')
    .all<Record<string, unknown>>();
  return (res.results ?? []).map((r) => ({
    id: String(r.id),
    serviceId: r.service_id ? String(r.service_id) : null,
    serviceName: String(r.service_name),
    preferredDate: String(r.preferred_date),
    preferredTime: String(r.preferred_time),
    customerName: String(r.customer_name),
    customerPhone: String(r.customer_phone),
    notes: String(r.notes ?? ''),
    source: String(r.source ?? 'website_modal'),
    status: String(r.status) as BookingRecord['status'],
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }));
}

export async function getAllAdminUsers(db: D1Database): Promise<AdminUserRecord[]> {
  const res = await db
    .prepare('SELECT * FROM admin_users ORDER BY role ASC, created_at ASC')
    .all<Record<string, unknown>>();
  return (res.results ?? []).map((r) => ({
    email: String(r.email),
    displayName: String(r.display_name ?? ''),
    role: r.role === 'staff' ? 'staff' : 'admin',
    permissions: safeJson(String(r.permissions_json ?? '[]'), []),
    isActive: Number(r.is_active ?? 1) === 1,
    lastLoginAt: r.last_login_at ? String(r.last_login_at) : null,
    createdAt: String(r.created_at),
  }));
}

export async function getAllAdminRedirects(db: D1Database): Promise<RedirectRecord[]> {
  const res = await db
    .prepare('SELECT * FROM redirects ORDER BY updated_at DESC')
    .all<Record<string, unknown>>();
  return (res.results ?? []).map((r) => ({
    id: String(r.id),
    sourcePath: String(r.source_path),
    targetUrl: String(r.target_url),
    statusCode: Number(r.status_code) === 302 ? 302 : 301,
    isActive: Number(r.is_active ?? 1) === 1,
    hits: Number(r.hits ?? 0),
    note: String(r.note ?? ''),
    updatedAt: String(r.updated_at),
  }));
}

export async function getAllAdminGbpLogs(db: D1Database): Promise<GbpSyncLogRecord[]> {
  const res = await db
    .prepare('SELECT * FROM gbp_sync_logs ORDER BY created_at DESC LIMIT 50')
    .all<Record<string, unknown>>();
  return (res.results ?? []).map((r) => ({
    id: String(r.id),
    action: String(r.action),
    targetType: String(r.target_type),
    targetId: String(r.target_id ?? ''),
    syncMode: String(r.sync_mode),
    status: String(r.status),
    requestSummary: String(r.request_summary ?? ''),
    responseSummary: String(r.response_summary ?? ''),
    errorMessage: String(r.error_message ?? ''),
    actorEmail: String(r.actor_email),
    createdAt: String(r.created_at),
  }));
}

export async function getAllAdminCmsData(db: D1Database) {
  const [settings, catRes, svcRes, pkgRes, offerRes, galRes, baRes, seoRes] = await Promise.all([
    getSiteSettings(),
    db.prepare('SELECT * FROM service_categories ORDER BY sort_order ASC, title ASC').all<Record<string, unknown>>(),
    db.prepare('SELECT * FROM services ORDER BY sort_order ASC, name ASC').all<Record<string, unknown>>(),
    db.prepare('SELECT * FROM packages ORDER BY sort_order ASC, name ASC').all<Record<string, unknown>>(),
    db.prepare('SELECT * FROM offers ORDER BY sort_order ASC, created_at DESC').all<Record<string, unknown>>(),
    db.prepare('SELECT * FROM gallery_items ORDER BY sort_order ASC, created_at DESC').all<Record<string, unknown>>(),
    db.prepare('SELECT * FROM before_after_pairs ORDER BY sort_order ASC, created_at DESC').all<Record<string, unknown>>(),
    db.prepare('SELECT * FROM seo_pages ORDER BY route_path ASC').all<Record<string, unknown>>(),
  ]);

  return {
    settings,
    categories: (catRes.results ?? []).map(mapCategory),
    services: (svcRes.results ?? []).map(mapService),
    packages: (pkgRes.results ?? []).map(mapPackage),
    offers: (offerRes.results ?? []).map(mapOffer),
    galleryItems: (galRes.results ?? []).map(mapGalleryItem),
    beforeAfterPairs: (baRes.results ?? []).map(mapBeforeAfter),
    seoPages: (seoRes.results ?? []).map((row) => ({
      routePath: String(row.route_path),
      title: String(row.title),
      metaDescription: String(row.meta_description),
      ogTitle: String(row.og_title ?? ''),
      ogDescription: String(row.og_description ?? ''),
      ogImage: String(row.og_image ?? ''),
      canonicalPath: String(row.canonical_path ?? row.route_path),
      noindex: Number(row.noindex ?? 0) === 1,
      updatedAt: String(row.updated_at ?? ''),
    })),
  };
}
