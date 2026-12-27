import { NextResponse } from 'next/server';
import { z } from 'zod';
import { logAudit, requireAdminApi } from '@/lib/auth';
import { bumpContentVersionAndRevalidate, getAllAdminCmsData } from '@/lib/db';
import { generateId, isValidHttpOrRelativeUrl, sanitizeSlug, sanitizeText } from '@/lib/security';

const CategoryPayloadSchema = z.object({
  kind: z.literal('category'),
  id: z.string().max(100).optional(),
  slug: z.string().min(2).max(120),
  title: z.string().min(2).max(120),
  subtitle: z.string().max(200).optional().default(''),
  badge: z.string().max(60).optional().default(''),
  sortOrder: z.number().int().min(0).max(999).optional().default(0),
  isPublished: z.boolean().optional().default(true),
  seoTitle: z.string().max(180).optional().default(''),
  seoDescription: z.string().max(320).optional().default(''),
  introText: z.string().max(1000).optional().default(''),
  suitableFor: z.string().max(500).optional().default(''),
  expectationText: z.string().max(500).optional().default(''),
  aftercareText: z.string().max(500).optional().default(''),
  imageUrl: z.string().max(500).optional().default('/images/gallery/new-gallery-1.webp'),
});

const ServicePayloadSchema = z.object({
  kind: z.literal('service').optional().default('service'),
  id: z.string().max(100).optional(),
  categoryId: z.string().min(2).max(100),
  slug: z.string().min(2).max(120).optional(),
  name: z.string().min(2).max(160),
  description: z.string().max(600).optional().default(''),
  priceInr: z.number().int().min(0).max(500000),
  originalPriceInr: z.number().int().min(0).max(500000).nullable().optional().default(null),
  priceDisplay: z.string().max(40).optional().default(''),
  durationMinutes: z.number().int().min(1).max(600).nullable().optional().default(null),
  isPopular: z.boolean().optional().default(false),
  isFeatured: z.boolean().optional().default(false),
  isPublished: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(999).optional().default(0),
  imageUrl: z.string().max(500).optional().default(''),
  features: z.array(z.string().max(120)).max(12).optional().default([]),
});

const ReorderSchema = z.object({
  kind: z.literal('reorder'),
  table: z.enum(['services', 'categories']),
  orderedIds: z.array(z.string().min(1).max(100)).min(1).max(200),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, 'manage_services');
  if ('error' in auth) return auth.error;
  const cms = await getAllAdminCmsData(auth.db);
  return NextResponse.json({ categories: cms.categories, services: cms.services });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, 'manage_services');
  if ('error' in auth) return auth.error;
  const { db, session } = auth;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  if ((body as { kind?: string }).kind === 'category') {
    const parsed = CategoryPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid category data' }, { status: 400 });
    }
    const c = parsed.data;
    if (!isValidHttpOrRelativeUrl(c.imageUrl)) {
      return NextResponse.json({ error: 'Invalid category image URL' }, { status: 400 });
    }
    const id = c.id || generateId('cat');
    const slug = sanitizeSlug(c.slug, id);

    await db
      .prepare(
        `INSERT INTO service_categories (id, slug, title, subtitle, badge, sort_order, is_published, seo_title, seo_description, intro_text, suitable_for, expectation_text, aftercare_text, image_url, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
      )
      .bind(
        id,
        slug,
        sanitizeText(c.title, 120),
        sanitizeText(c.subtitle, 200),
        sanitizeText(c.badge, 60),
        c.sortOrder,
        c.isPublished ? 1 : 0,
        sanitizeText(c.seoTitle, 180),
        sanitizeText(c.seoDescription, 320),
        sanitizeText(c.introText, 1000),
        sanitizeText(c.suitableFor, 500),
        sanitizeText(c.expectationText, 500),
        sanitizeText(c.aftercareText, 500),
        c.imageUrl
      )
      .run();

    await bumpContentVersionAndRevalidate(db);
    await logAudit(db, session, 'create', 'service_category', id, { title: c.title, slug }, request);
    return NextResponse.json({ ok: true, id });
  }

  const parsed = ServicePayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid service data' }, { status: 400 });
  }
  const s = parsed.data;
  if (s.imageUrl && !isValidHttpOrRelativeUrl(s.imageUrl)) {
    return NextResponse.json({ error: 'Invalid service image URL' }, { status: 400 });
  }

  const id = s.id || generateId('svc');
  const slug = sanitizeSlug(s.slug || s.name, id);
  const priceDisplay = sanitizeText(s.priceDisplay, 40) || `₹${s.priceInr.toLocaleString('en-IN')}`;

  await db
    .prepare(
      `INSERT INTO services (id, category_id, slug, name, description, price_inr, original_price_inr, price_display, duration_minutes, is_popular, is_featured, is_published, sort_order, image_url, features_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    )
    .bind(
      id,
      s.categoryId,
      slug,
      sanitizeText(s.name, 160),
      sanitizeText(s.description, 600),
      s.priceInr,
      s.originalPriceInr,
      priceDisplay,
      s.durationMinutes,
      s.isPopular ? 1 : 0,
      s.isFeatured ? 1 : 0,
      s.isPublished ? 1 : 0,
      s.sortOrder,
      s.imageUrl,
      JSON.stringify(s.features.map((f) => sanitizeText(f, 120)))
    )
    .run();

  await bumpContentVersionAndRevalidate(db);
  await logAudit(db, session, 'create', 'service', id, { name: s.name, priceInr: s.priceInr }, request);
  return NextResponse.json({ ok: true, id });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi(request, 'manage_services');
  if ('error' in auth) return auth.error;
  const { db, session } = auth;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const kind = (body as { kind?: string }).kind;

  if (kind === 'reorder') {
    const parsed = ReorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid reorder payload' }, { status: 400 });
    }
    const table = parsed.data.table === 'categories' ? 'service_categories' : 'services';
    const stmts = parsed.data.orderedIds.map((id, idx) =>
      db.prepare(`UPDATE ${table} SET sort_order = ?, updated_at = datetime('now') WHERE id = ?`).bind(idx + 1, id)
    );
    await db.batch(stmts);
    await bumpContentVersionAndRevalidate(db);
    await logAudit(db, session, 'reorder', table, 'batch', { count: stmts.length }, request);
    return NextResponse.json({ ok: true });
  }

  if (kind === 'category') {
    const parsed = CategoryPayloadSchema.safeParse(body);
    if (!parsed.success || !parsed.data.id) {
      return NextResponse.json({ error: 'Category id and valid fields are required' }, { status: 400 });
    }
    const c = parsed.data;
    if (!isValidHttpOrRelativeUrl(c.imageUrl)) {
      return NextResponse.json({ error: 'Invalid category image URL' }, { status: 400 });
    }

    await db
      .prepare(
        `UPDATE service_categories
         SET slug = ?, title = ?, subtitle = ?, badge = ?, sort_order = ?, is_published = ?, seo_title = ?, seo_description = ?, intro_text = ?, suitable_for = ?, expectation_text = ?, aftercare_text = ?, image_url = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .bind(
        sanitizeSlug(c.slug, c.id!),
        sanitizeText(c.title, 120),
        sanitizeText(c.subtitle, 200),
        sanitizeText(c.badge, 60),
        c.sortOrder,
        c.isPublished ? 1 : 0,
        sanitizeText(c.seoTitle, 180),
        sanitizeText(c.seoDescription, 320),
        sanitizeText(c.introText, 1000),
        sanitizeText(c.suitableFor, 500),
        sanitizeText(c.expectationText, 500),
        sanitizeText(c.aftercareText, 500),
        c.imageUrl,
        c.id!
      )
      .run();

    await bumpContentVersionAndRevalidate(db);
    await logAudit(db, session, 'update', 'service_category', c.id!, { title: c.title }, request);
    return NextResponse.json({ ok: true });
  }

  const parsed = ServicePayloadSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ error: 'Service id and valid fields are required' }, { status: 400 });
  }
  const s = parsed.data;
  if (s.imageUrl && !isValidHttpOrRelativeUrl(s.imageUrl)) {
    return NextResponse.json({ error: 'Invalid service image URL' }, { status: 400 });
  }
  const priceDisplay = sanitizeText(s.priceDisplay, 40) || `₹${s.priceInr.toLocaleString('en-IN')}`;

  await db
    .prepare(
      `UPDATE services
       SET category_id = ?, slug = ?, name = ?, description = ?, price_inr = ?, original_price_inr = ?, price_display = ?, duration_minutes = ?, is_popular = ?, is_featured = ?, is_published = ?, sort_order = ?, image_url = ?, features_json = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
    .bind(
      s.categoryId,
      sanitizeSlug(s.slug || s.name, s.id!),
      sanitizeText(s.name, 160),
      sanitizeText(s.description, 600),
      s.priceInr,
      s.originalPriceInr,
      priceDisplay,
      s.durationMinutes,
      s.isPopular ? 1 : 0,
      s.isFeatured ? 1 : 0,
      s.isPublished ? 1 : 0,
      s.sortOrder,
      s.imageUrl,
      JSON.stringify(s.features.map((f) => sanitizeText(f, 120))),
      s.id!
    )
    .run();

  await bumpContentVersionAndRevalidate(db);
  await logAudit(db, session, 'update', 'service', s.id!, { name: s.name, priceInr: s.priceInr }, request);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi(request, 'manage_services');
  if ('error' in auth) return auth.error;
  const { db, session } = auth;

  const url = new URL(request.url);
  const id = url.searchParams.get('id') || '';
  const kind = url.searchParams.get('kind') || 'service';
  if (!id) {
    return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  }

  if (kind === 'category') {
    await db.prepare('DELETE FROM service_categories WHERE id = ?').bind(id).run();
    await logAudit(db, session, 'delete', 'service_category', id, {}, request);
  } else {
    await db.prepare('DELETE FROM services WHERE id = ?').bind(id).run();
    await logAudit(db, session, 'delete', 'service', id, {}, request);
  }

  await bumpContentVersionAndRevalidate(db);
  return NextResponse.json({ ok: true });
}
