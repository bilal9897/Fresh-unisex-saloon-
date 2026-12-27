import { NextResponse } from 'next/server';
import { z } from 'zod';
import { logAudit, requireAdminApi } from '@/lib/auth';
import { bumpContentVersionAndRevalidate } from '@/lib/db';

const RestoreSchema = z.object({
  confirmRestore: z.literal(true),
  snapshot: z.object({
    version: z.number(),
    site_settings: z.array(z.record(z.unknown())).optional(),
    seo_pages: z.array(z.record(z.unknown())).optional(),
    service_categories: z.array(z.record(z.unknown())).optional(),
    services: z.array(z.record(z.unknown())).optional(),
    packages: z.array(z.record(z.unknown())).optional(),
    offers: z.array(z.record(z.unknown())).optional(),
    gallery_items: z.array(z.record(z.unknown())).optional(),
    before_after_pairs: z.array(z.record(z.unknown())).optional(),
    redirects: z.array(z.record(z.unknown())).optional(),
  }),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, 'manage_backups');
  if ('error' in auth) return auth.error;
  const { db, session } = auth;

  // Export strictly sanitized content tables (never oauth_tokens or admin_sessions)
  const [settings, seo, categories, services, packages, offers, gallery, beforeAfter, redirects] =
    await Promise.all([
      db.prepare('SELECT * FROM site_settings').all(),
      db.prepare('SELECT * FROM seo_pages').all(),
      db.prepare('SELECT * FROM service_categories').all(),
      db.prepare('SELECT * FROM services').all(),
      db.prepare('SELECT * FROM packages').all(),
      db.prepare('SELECT * FROM offers').all(),
      db.prepare('SELECT * FROM gallery_items').all(),
      db.prepare('SELECT * FROM before_after_pairs').all(),
      db.prepare('SELECT * FROM redirects').all(),
    ]);

  await logAudit(db, session, 'export_backup', 'database', 'snapshot', {}, request);

  const snapshot = {
    version: 1,
    exportedAt: new Date().toISOString(),
    exportedBy: session.email,
    site_settings: settings.results ?? [],
    seo_pages: seo.results ?? [],
    service_categories: categories.results ?? [],
    services: services.results ?? [],
    packages: packages.results ?? [],
    offers: offers.results ?? [],
    gallery_items: gallery.results ?? [],
    before_after_pairs: beforeAfter.results ?? [],
    redirects: redirects.results ?? [],
  };

  return new NextResponse(JSON.stringify(snapshot, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="fresh-salon-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, 'manage_backups');
  if ('error' in auth) return auth.error;
  const { db, session } = auth;

  const body = await request.json().catch(() => null);
  const parsed = RestoreSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Valid backup snapshot and confirmRestore: true are required.' },
      { status: 400 }
    );
  }

  const snap = parsed.data.snapshot;
  const stmts: D1PreparedStatement[] = [];

  if (snap.service_categories?.length) {
    stmts.push(db.prepare('DELETE FROM services'));
    stmts.push(db.prepare('DELETE FROM service_categories'));
    for (const c of snap.service_categories) {
      stmts.push(
        db
          .prepare(
            `INSERT INTO service_categories (id, slug, title, subtitle, badge, sort_order, is_published, seo_title, seo_description, intro_text, suitable_for, expectation_text, aftercare_text, image_url, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), datetime('now'))`
          )
          .bind(
            String(c.id),
            String(c.slug),
            String(c.title),
            String(c.subtitle ?? ''),
            String(c.badge ?? ''),
            Number(c.sort_order ?? 0),
            Number(c.is_published ?? 1),
            String(c.seo_title ?? ''),
            String(c.seo_description ?? ''),
            String(c.intro_text ?? ''),
            String(c.suitable_for ?? ''),
            String(c.expectation_text ?? ''),
            String(c.aftercare_text ?? ''),
            String(c.image_url ?? '/images/gallery/new-gallery-1.webp'),
            c.created_at ? String(c.created_at) : null
          )
      );
    }
  }

  if (snap.services?.length) {
    if (!snap.service_categories?.length) stmts.push(db.prepare('DELETE FROM services'));
    for (const s of snap.services) {
      stmts.push(
        db
          .prepare(
            `INSERT INTO services (id, category_id, slug, name, description, price_inr, original_price_inr, price_display, duration_minutes, is_popular, is_featured, is_published, sort_order, image_url, features_json, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), datetime('now'))`
          )
          .bind(
            String(s.id),
            String(s.category_id),
            String(s.slug),
            String(s.name),
            String(s.description ?? ''),
            Number(s.price_inr ?? 0),
            s.original_price_inr != null ? Number(s.original_price_inr) : null,
            String(s.price_display ?? ''),
            s.duration_minutes != null ? Number(s.duration_minutes) : null,
            Number(s.is_popular ?? 0),
            Number(s.is_featured ?? 0),
            Number(s.is_published ?? 1),
            Number(s.sort_order ?? 0),
            String(s.image_url ?? ''),
            String(s.features_json ?? '[]'),
            s.created_at ? String(s.created_at) : null
          )
      );
    }
  }

  if (snap.packages?.length) {
    stmts.push(db.prepare('DELETE FROM packages'));
    for (const p of snap.packages) {
      stmts.push(
        db
          .prepare(
            `INSERT INTO packages (id, slug, badge, name, description, price_inr, original_price_inr, savings_text, duration_minutes, includes_json, image_url, is_published, sort_order, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), datetime('now'))`
          )
          .bind(
            String(p.id),
            String(p.slug),
            String(p.badge ?? 'BEST VALUE'),
            String(p.name),
            String(p.description ?? ''),
            Number(p.price_inr ?? 0),
            p.original_price_inr != null ? Number(p.original_price_inr) : null,
            String(p.savings_text ?? ''),
            p.duration_minutes != null ? Number(p.duration_minutes) : null,
            String(p.includes_json ?? '[]'),
            String(p.image_url ?? ''),
            Number(p.is_published ?? 1),
            Number(p.sort_order ?? 0),
            p.created_at ? String(p.created_at) : null
          )
      );
    }
  }

  if (snap.offers?.length) {
    stmts.push(db.prepare('DELETE FROM offers'));
    for (const o of snap.offers) {
      stmts.push(
        db
          .prepare(
            `INSERT INTO offers (id, title, subtitle, badge, discount_text, promo_code, original_price_inr, offer_price_inr, starts_at, expires_at, show_homepage_banner, is_published, sort_order, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), datetime('now'))`
          )
          .bind(
            String(o.id),
            String(o.title),
            String(o.subtitle ?? ''),
            String(o.badge ?? 'LIMITED OFFER'),
            String(o.discount_text ?? ''),
            String(o.promo_code ?? ''),
            o.original_price_inr != null ? Number(o.original_price_inr) : null,
            o.offer_price_inr != null ? Number(o.offer_price_inr) : null,
            o.starts_at ? String(o.starts_at) : null,
            o.expires_at ? String(o.expires_at) : null,
            Number(o.show_homepage_banner ?? 1),
            Number(o.is_published ?? 1),
            Number(o.sort_order ?? 0),
            o.created_at ? String(o.created_at) : null
          )
      );
    }
  }

  if (stmts.length > 0) {
    await db.batch(stmts);
  }

  await bumpContentVersionAndRevalidate(db);
  await logAudit(db, session, 'restore_backup', 'database', 'snapshot', { statements: stmts.length }, request);

  return NextResponse.json({ ok: true, restoredStatements: stmts.length });
}
