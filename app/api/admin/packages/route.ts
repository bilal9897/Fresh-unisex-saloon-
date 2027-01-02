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
  imageUrl: z.string().max(500).optional().default(''),
  isPublished: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(999).optional(),
}).refine(p => p.originalPriceInr == null || p.originalPriceInr >= p.priceInr, {
  message: 'Original price must be at least the package price.',
});
const ReorderSchema = z.object({
  action: z.literal('reorder'),
  orderedIds: z.array(z.string().min(1).max(100)).min(1).max(1000),
});
const VisibilitySchema = z.object({
  action: z.literal('visibility'), id: z.string().min(1).max(100), isPublished: z.boolean(),
});

function savingsFor(p: z.infer<typeof PackageSchema>) {
  return sanitizeText(p.savingsText, 60) ||
    (p.originalPriceInr != null && p.originalPriceInr > p.priceInr
      ? `Save ₹${(p.originalPriceInr - p.priceInr).toLocaleString('en-IN')}` : '');
}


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
  const savings = savingsFor(p);
  const existingSlug = await db.prepare('SELECT id FROM packages WHERE slug = ?').bind(slug).first();
  if (existingSlug) return NextResponse.json({ error: 'A package with this name already exists.' }, { status: 409 });
  const lastOrder = await db.prepare('SELECT MAX(sort_order) AS last_order FROM packages').first<{ last_order: number | null }>();
  const sortOrder = p.sortOrder ?? Math.min(999, (lastOrder?.last_order ?? -1) + 1);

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
      sortOrder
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
  if (body && typeof body === 'object' && 'action' in body && body.action === 'reorder') {
    const parsed = ReorderSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Invalid package order.' }, { status: 400 });
    const ids = parsed.data.orderedIds;
    const rows = await db.prepare('SELECT id FROM packages').all<{ id: string }>();
    const known = new Set((rows.results ?? []).map(row => row.id));
    if (ids.length !== known.size || new Set(ids).size !== ids.length || ids.some(id => !known.has(id))) {
      return NextResponse.json({ error: 'Package list changed. Please refresh and retry.' }, { status: 409 });
    }
    await db.batch(ids.map((id, index) => db.prepare("UPDATE packages SET sort_order = ?, updated_at = datetime('now') WHERE id = ?").bind(index, id)));
    await bumpContentVersionAndRevalidate(db);
    await logAudit(db, session, 'reorder', 'package', 'all', { orderedIds: ids }, request);
    return NextResponse.json({ ok: true });
  }
  if (body && typeof body === 'object' && 'action' in body && body.action === 'visibility') {
    const parsed = VisibilitySchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Invalid package visibility.' }, { status: 400 });
    const { id, isPublished } = parsed.data;
    const result = await db.prepare("UPDATE packages SET is_published = ?, updated_at = datetime('now') WHERE id = ?").bind(isPublished ? 1 : 0, id).run();
    if (!result.meta.changes) return NextResponse.json({ error: 'Package not found.' }, { status: 404 });
    await bumpContentVersionAndRevalidate(db);
    await logAudit(db, session, 'update_visibility', 'package', id, { isPublished }, request);
    return NextResponse.json({ ok: true });
  }
  const parsed = PackageSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ error: 'Package id and valid fields required' }, { status: 400 });
  }
  const p = parsed.data;
  if (!isValidHttpOrRelativeUrl(p.imageUrl)) {
    return NextResponse.json({ error: 'Invalid image URL' }, { status: 400 });
  }

  const existing = await db.prepare('SELECT sort_order FROM packages WHERE id = ?').bind(p.id).first<{ sort_order: number }>();
  if (!existing) return NextResponse.json({ error: 'Package not found.' }, { status: 404 });
  const slug = sanitizeSlug(p.slug || p.name, p.id);
  const duplicate = await db.prepare('SELECT id FROM packages WHERE slug = ? AND id != ?').bind(slug, p.id).first();
  if (duplicate) return NextResponse.json({ error: 'A package with this URL already exists.' }, { status: 409 });
  await db
    .prepare(
      `UPDATE packages
       SET slug = ?, badge = ?, name = ?, description = ?, price_inr = ?, original_price_inr = ?, savings_text = ?, duration_minutes = ?, includes_json = ?, image_url = ?, is_published = ?, sort_order = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
    .bind(
      slug,
      sanitizeText(p.badge, 60),
      sanitizeText(p.name, 160),
      sanitizeText(p.description, 500),
      p.priceInr,
      p.originalPriceInr,
      savingsFor(p),
      p.durationMinutes,
      JSON.stringify(p.includes.map((i) => sanitizeText(i, 120))),
      p.imageUrl,
      p.isPublished ? 1 : 0,
      p.sortOrder ?? existing.sort_order,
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

  const result = await auth.db.prepare('DELETE FROM packages WHERE id = ?').bind(id).run();
  if (!result.meta.changes) return NextResponse.json({ error: 'Package not found.' }, { status: 404 });
  await bumpContentVersionAndRevalidate(auth.db);
  await logAudit(auth.db, auth.session, 'delete', 'package', id, {}, request);
  return NextResponse.json({ ok: true });
}
