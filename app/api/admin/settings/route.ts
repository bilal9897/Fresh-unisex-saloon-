import { NextResponse } from 'next/server';
import { z } from 'zod';
import { logAudit, requireAdminApi } from '@/lib/auth';
import { bumpContentVersionAndRevalidate, getAllAdminCmsData } from '@/lib/db';
import { isValidHttpOrRelativeUrl, sanitizePhone, sanitizeText } from '@/lib/security';

const SettingsPatchSchema = z.object({
  kind: z.literal('settings').optional().default('settings'),
  brandName: z.string().min(2).max(120),
  subBrandName: z.string().min(2).max(120),
  tagline: z.string().max(160),
  headline: z.string().max(240),
  subheadline: z.string().max(400),
  phone: z.string().min(7).max(32),
  whatsappNumber: z.string().min(8).max(24),
  email: z.string().max(160).optional().default(''),
  addressLine: z.string().min(4).max(300),
  landmark: z.string().max(160),
  locality: z.string().min(2).max(80),
  region: z.string().min(2).max(80),
  postalCode: z.string().min(4).max(20),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  mapsEmbedUrl: z.string().max(1200),
  mapsPlaceUrl: z.string().max(500),
  googleReviewUrl: z.string().max(500),
  instagramHandle: z.string().max(80),
  instagramUrl: z.string().max(500),
  openingTime: z.string().regex(/^\d{2}:\d{2}$/),
  closingTime: z.string().regex(/^\d{2}:\d{2}$/),
  hoursDisplay: z.string().max(160),
  specialHours: z
    .array(
      z.object({
        date: z.string().max(40),
        label: z.string().max(100),
        hours: z.string().max(80),
        closed: z.boolean().optional(),
      })
    )
    .max(30)
    .optional()
    .default([]),
  aboutEyebrow: z.string().max(100),
  aboutHeading: z.string().max(200),
  aboutSummary: z.string().max(1200),
  experienceStat: z.string().max(60),
  milestoneStat: z.string().max(60),
  teamStat: z.string().max(60),
  teamMembers: z
    .array(
      z.object({
        name: z.string().max(100),
        role: z.string().max(100),
        bio: z.string().max(300).optional(),
        imageUrl: z.string().max(500).optional(),
      })
    )
    .max(30)
    .optional()
    .default([]),
  bookingTimeSlots: z.array(z.string().max(30)).max(40).optional().default([]),
  heroVideoUrl: z.string().max(500).optional(),
  heroDesktopImage: z.string().max(500).optional(),
  heroMobileImage: z.string().max(500).optional(),
  logoUrl: z.string().max(500).optional(),
});

const SeoPageSchema = z.object({
  kind: z.literal('seo_page'),
  routePath: z.string().min(1).max(160),
  title: z.string().min(2).max(180),
  metaDescription: z.string().min(2).max(360),
  ogTitle: z.string().max(180).optional().default(''),
  ogDescription: z.string().max(360).optional().default(''),
  ogImage: z.string().max(500).optional().default(''),
  canonicalPath: z.string().min(1).max(200),
  noindex: z.boolean().optional().default(false),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, 'manage_settings');
  if ('error' in auth) return auth.error;
  const cms = await getAllAdminCmsData(auth.db);
  return NextResponse.json({ settings: cms.settings, seoPages: cms.seoPages });
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if ((body as { kind?: string }).kind === 'seo_page') {
    const auth = await requireAdminApi(request, 'manage_seo');
    if ('error' in auth) return auth.error;
    const parsed = SeoPageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid SEO data' }, { status: 400 });
    }
    const p = parsed.data;
    const routePath = p.routePath.startsWith('/') ? p.routePath : `/${p.routePath}`;
    await auth.db
      .prepare(
        `INSERT INTO seo_pages (route_path, title, meta_description, og_title, og_description, og_image, canonical_path, noindex, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(route_path) DO UPDATE SET
           title = excluded.title,
           meta_description = excluded.meta_description,
           og_title = excluded.og_title,
           og_description = excluded.og_description,
           og_image = excluded.og_image,
           canonical_path = excluded.canonical_path,
           noindex = excluded.noindex,
           updated_at = datetime('now')`
      )
      .bind(
        routePath,
        sanitizeText(p.title, 180),
        sanitizeText(p.metaDescription, 360),
        sanitizeText(p.ogTitle, 180),
        sanitizeText(p.ogDescription, 360),
        p.ogImage,
        p.canonicalPath.startsWith('/') ? p.canonicalPath : `/${p.canonicalPath}`,
        p.noindex ? 1 : 0
      )
      .run();

    await bumpContentVersionAndRevalidate(auth.db);
    await logAudit(auth.db, auth.session, 'update', 'seo_page', routePath, { title: p.title }, request);
    return NextResponse.json({ ok: true });
  }

  const auth = await requireAdminApi(request, 'manage_settings');
  if ('error' in auth) return auth.error;

  const parsed = SettingsPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid settings payload' }, { status: 400 });
  }
  const s = parsed.data;
  const urls = [s.mapsEmbedUrl, s.mapsPlaceUrl, s.googleReviewUrl, s.instagramUrl];
  if (urls.some((u) => u && !isValidHttpOrRelativeUrl(u))) {
    return NextResponse.json({ error: 'Invalid URL in settings' }, { status: 400 });
  }

  await auth.db
    .prepare(
      `UPDATE site_settings SET
        brand_name = ?, sub_brand_name = ?, tagline = ?, headline = ?, subheadline = ?,
        phone = ?, whatsapp_number = ?, email = ?,
        address_line = ?, landmark = ?, locality = ?, region = ?, postal_code = ?,
        latitude = ?, longitude = ?, maps_embed_url = ?, maps_place_url = ?, google_review_url = ?,
        instagram_handle = ?, instagram_url = ?,
        opening_time = ?, closing_time = ?, hours_display = ?, special_hours_json = ?,
        about_eyebrow = ?, about_heading = ?, about_summary = ?,
        experience_stat = ?, milestone_stat = ?, team_stat = ?, team_members_json = ?,
        booking_time_slots_json = ?,
        hero_video_url = COALESCE(?, hero_video_url),
        hero_desktop_image = COALESCE(?, hero_desktop_image),
        hero_mobile_image = COALESCE(?, hero_mobile_image),
        logo_url = COALESCE(?, logo_url),
        content_version = content_version + 1,
        updated_at = datetime('now')
       WHERE id = 'default'`
    )
    .bind(
      sanitizeText(s.brandName, 120),
      sanitizeText(s.subBrandName, 120),
      sanitizeText(s.tagline, 160),
      sanitizeText(s.headline, 240),
      sanitizeText(s.subheadline, 400),
      sanitizePhone(s.phone),
      s.whatsappNumber.replace(/\D/g, ''),
      sanitizeText(s.email, 160),
      sanitizeText(s.addressLine, 300),
      sanitizeText(s.landmark, 160),
      sanitizeText(s.locality, 80),
      sanitizeText(s.region, 80),
      sanitizeText(s.postalCode, 20),
      s.latitude,
      s.longitude,
      s.mapsEmbedUrl,
      s.mapsPlaceUrl,
      s.googleReviewUrl,
      sanitizeText(s.instagramHandle, 80),
      s.instagramUrl,
      s.openingTime,
      s.closingTime,
      sanitizeText(s.hoursDisplay, 160),
      JSON.stringify(s.specialHours),
      sanitizeText(s.aboutEyebrow, 100),
      sanitizeText(s.aboutHeading, 200),
      sanitizeText(s.aboutSummary, 1200),
      sanitizeText(s.experienceStat, 60),
      sanitizeText(s.milestoneStat, 60),
      sanitizeText(s.teamStat, 60),
      JSON.stringify(s.teamMembers),
      JSON.stringify(s.bookingTimeSlots),
      s.heroVideoUrl && isValidHttpOrRelativeUrl(s.heroVideoUrl) ? s.heroVideoUrl : null,
      s.heroDesktopImage && isValidHttpOrRelativeUrl(s.heroDesktopImage) ? s.heroDesktopImage : null,
      s.heroMobileImage && isValidHttpOrRelativeUrl(s.heroMobileImage) ? s.heroMobileImage : null,
      s.logoUrl && isValidHttpOrRelativeUrl(s.logoUrl) ? s.logoUrl : null
    )
    .run();

  await bumpContentVersionAndRevalidate(auth.db);
  await logAudit(auth.db, auth.session, 'update', 'site_settings', 'default', { brandName: s.brandName }, request);
  return NextResponse.json({ ok: true });
}
