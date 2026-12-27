import { NextResponse } from 'next/server';
import { z } from 'zod';
import { logAudit, requireAdminApi } from '@/lib/auth';
import { bumpContentVersionAndRevalidate, getAllAdminCmsData } from '@/lib/db';
import { generateId, isValidHttpOrRelativeUrl, sanitizeSlug, sanitizeText } from '@/lib/security';

const PackageSchema = z.object({
  id: z.string().max(100).optional(),
  slug: z.string().max(120).optional(),
  badge: z.string().max(60).optional().default('BEST VALUE'),
  name: z.string().min(2).max(160),
  description: z.string().max(500).optional().default(''),
  priceInr: z.number().int().min(0).max(500000),
  originalPriceInr: z.number().int().min(0).max(500000).nullable().optional().default(null),
  savingsText: z.string().max(60).optional().default(''),
  durationMinutes: z.number().int().min(1).max(600).nullable().optional().default(null),
  includes: z.array(z.string().max(120)).max(20).optional().default([]),
  imageUrl: z.string().max(500).optional().default('/images/gallery/new-gallery-2.webp'),
  isPublished: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(999).optional().default(0),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, 'manage_services');
  if ('error' in auth) return auth.error;
  const cms = await getAllAdminCmsData(auth.db);
  return NextResponse.json({ packages: cms.packages });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, 'manage_services');
  if ('error' in auth) return auth.error;
  const { db, session } = auth;

  const body = await request.json().catch(() => null);
  const parsed = PackageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid package' }, { status: 400 });
  }
  const p = parsed.data;
  if (!isValidHttpOrRelativeUrl(p.imageUrl)) {
    return NextResponse.json({ error: 'Invalid image URL' }, { status: 400 });
  }

  const id = p.id || generateId('pkg');
  const slug = sanitizeSlug(p.slug || p.name, id);
  const savings =
    sanitizeText(p.savingsText, 60) ||
    (p.originalPriceInr && p.originalPriceInr > p.priceInr
      ? `Save ₹${(p.originalPriceInr - p.priceInr).toLocaleString('en-IN')}`
      : '');

  await db
    .prepare(
      `INSERT INTO packages (id, slug, badge, name, description, price_inr, original_price_inr, savings_text, duration_minutes, includes_json, image_url, is_published, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    )
    .bind(
      id,
      slug,
      sanitizeText(p.badge, 60),
      sanitizeText(p.name, 160),
      sanitizeText(p.description, 500),
      p.priceInr,
      p.originalPriceInr,
      savings,
      p.durationMinutes,
      JSON.stringify(p.includes.map((i) => sanitizeText(i, 120))),
      p.imageUrl,
      p.isPublished ? 1 : 0,
      p.sortOrder
    )
    .run();

  await bumpContentVersionAndRevalidate(db);
  await logAudit(db, session, 'create', 'package', id, { name: p.name, priceInr: p.priceInr }, request);
  return NextResponse.json({ ok: true, id });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi(request, 'manage_services');
  if ('error' in auth) return auth.error;
  const { db, session } = auth;

  const body = await request.json().catch(() => null);
  const parsed = PackageSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ error: 'Package id and valid fields required' }, { status: 400 });
  }
  const p = parsed.data;
  if (!isValidHttpOrRelativeUrl(p.imageUrl)) {
    return NextResponse.json({ error: 'Invalid image URL' }, { status: 400 });
  }

  await db
    .prepare(
      `UPDATE packages
       SET slug = ?, badge = ?, name = ?, description = ?, price_inr = ?, original_price_inr = ?, savings_text = ?, duration_minutes = ?, includes_json = ?, image_url = ?, is_published = ?, sort_order = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
    .bind(
      sanitizeSlug(p.slug || p.name, p.id!),
      sanitizeText(p.badge, 60),
      sanitizeText(p.name, 160),
      sanitizeText(p.description, 500),
      p.priceInr,
      p.originalPriceInr,
      sanitizeText(p.savingsText, 60),
      p.durationMinutes,
      JSON.stringify(p.includes.map((i) => sanitizeText(i, 120))),
      p.imageUrl,
      p.isPublished ? 1 : 0,
      p.sortOrder,
      p.id!
    )
    .run();

  await bumpContentVersionAndRevalidate(db);
  await logAudit(db, session, 'update', 'package', p.id!, { name: p.name, priceInr: p.priceInr }, request);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi(request, 'manage_services');
  if ('error' in auth) return auth.error;
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  await auth.db.prepare('DELETE FROM packages WHERE id = ?').bind(id).run();
  await bumpContentVersionAndRevalidate(auth.db);
  await logAudit(auth.db, auth.session, 'delete', 'package', id, {}, request);
  return NextResponse.json({ ok: true });
}
