import { NextResponse } from 'next/server';
import { z } from 'zod';
import { logAudit, requireAdminApi } from '@/lib/auth';
import { bumpContentVersionAndRevalidate, getAllAdminCmsData } from '@/lib/db';
import { getMediaBucket } from '@/lib/env';
import { generateId, isValidHttpOrRelativeUrl, sanitizeText } from '@/lib/security';

const GalleryItemSchema = z.object({
  kind: z.literal('item').optional().default('item'),
  id: z.string().max(100).optional(),
  title: z.string().min(2).max(160),
  mediaType: z.enum(['photo', 'video']).optional().default('photo'),
  category: z.string().max(80).optional().default('Haircuts'),
  description: z.string().max(500).optional().default(''),
  mediaUrl: z.string().min(1).max(500),
  posterUrl: z.string().max(500).optional().default(''),
  altText: z.string().max(240).optional().default(''),
  r2Key: z.string().max(240).optional().default(''),
  mimeType: z.string().max(100).optional().default(''),
  fileSize: z.number().int().min(0).optional().default(0),
  width: z.number().int().min(0).nullable().optional().default(null),
  height: z.number().int().min(0).nullable().optional().default(null),
  isFeatured: z.boolean().optional().default(false),
  isPublished: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(999).optional().default(0),
});

const BeforeAfterSchema = z.object({
  kind: z.literal('before_after'),
  id: z.string().max(100).optional(),
  pairNumber: z.string().max(20).optional().default('01'),
  title: z.string().min(2).max(160),
  category: z.string().max(80).optional().default('Transformation'),
  description: z.string().max(500).optional().default(''),
  beforeUrl: z.string().min(1).max(500),
  afterUrl: z.string().min(1).max(500),
  beforeAlt: z.string().max(240).optional().default('Before salon transformation'),
  afterAlt: z.string().max(240).optional().default('After salon transformation'),
  beforeR2Key: z.string().max(240).optional().default(''),
  afterR2Key: z.string().max(240).optional().default(''),
  isPublished: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(999).optional().default(0),
});

const ReorderSchema = z.object({
  kind: z.literal('reorder'),
  table: z.enum(['gallery_items', 'before_after_pairs']),
  orderedIds: z.array(z.string().min(1).max(100)).min(1).max(200),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, 'manage_gallery');
  if ('error' in auth) return auth.error;
  const cms = await getAllAdminCmsData(auth.db);
  return NextResponse.json({
    galleryItems: cms.galleryItems,
    beforeAfterPairs: cms.beforeAfterPairs,
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, 'manage_gallery');
  if ('error' in auth) return auth.error;
  const { db, session } = auth;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if ((body as { kind?: string }).kind === 'before_after') {
    const parsed = BeforeAfterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid pair data' }, { status: 400 });
    }
    const p = parsed.data;
    if (!isValidHttpOrRelativeUrl(p.beforeUrl) || !isValidHttpOrRelativeUrl(p.afterUrl)) {
      return NextResponse.json({ error: 'Invalid image URL' }, { status: 400 });
    }
    const id = p.id || generateId('ba');
    await db
      .prepare(
        `INSERT INTO before_after_pairs (id, pair_number, title, category, description, before_url, after_url, before_alt, after_alt, before_r2_key, after_r2_key, is_published, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
      )
      .bind(
        id,
        sanitizeText(p.pairNumber, 20),
        sanitizeText(p.title, 160),
        sanitizeText(p.category, 80),
        sanitizeText(p.description, 500),
        p.beforeUrl,
        p.afterUrl,
        sanitizeText(p.beforeAlt, 240),
        sanitizeText(p.afterAlt, 240),
        sanitizeText(p.beforeR2Key, 240),
        sanitizeText(p.afterR2Key, 240),
        p.isPublished ? 1 : 0,
        p.sortOrder
      )
      .run();

    await bumpContentVersionAndRevalidate(db);
    await logAudit(db, session, 'create', 'before_after_pair', id, { title: p.title }, request);
    return NextResponse.json({ ok: true, id });
  }

  const parsed = GalleryItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid gallery item' }, { status: 400 });
  }
  const g = parsed.data;
  if (!isValidHttpOrRelativeUrl(g.mediaUrl) || (g.posterUrl && !isValidHttpOrRelativeUrl(g.posterUrl))) {
    return NextResponse.json({ error: 'Invalid media URL' }, { status: 400 });
  }

  const id = g.id || generateId('gal');
  await db
    .prepare(
      `INSERT INTO gallery_items (id, title, media_type, category, description, media_url, poster_url, alt_text, r2_key, mime_type, file_size, width, height, is_featured, is_published, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    )
    .bind(
      id,
      sanitizeText(g.title, 160),
      g.mediaType,
      sanitizeText(g.category, 80),
      sanitizeText(g.description, 500),
      g.mediaUrl,
      g.posterUrl,
      sanitizeText(g.altText || g.title, 240),
      sanitizeText(g.r2Key, 240),
      sanitizeText(g.mimeType, 100),
      g.fileSize,
      g.width,
      g.height,
      g.isFeatured ? 1 : 0,
      g.isPublished ? 1 : 0,
      g.sortOrder
    )
    .run();

  await bumpContentVersionAndRevalidate(db);
  await logAudit(db, session, 'create', 'gallery_item', id, { title: g.title, mediaType: g.mediaType }, request);
  return NextResponse.json({ ok: true, id });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi(request, 'manage_gallery');
  if ('error' in auth) return auth.error;
  const { db, session } = auth;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const kind = (body as { kind?: string }).kind;
  if (kind === 'reorder') {
    const parsed = ReorderSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: 'Invalid reorder payload' }, { status: 400 });
    const table = parsed.data.table === 'before_after_pairs' ? 'before_after_pairs' : 'gallery_items';
    const stmts = parsed.data.orderedIds.map((id, idx) =>
      db.prepare(`UPDATE ${table} SET sort_order = ?, updated_at = datetime('now') WHERE id = ?`).bind(idx + 1, id)
    );
    await db.batch(stmts);
    await bumpContentVersionAndRevalidate(db);
    await logAudit(db, session, 'reorder', table, 'batch', { count: stmts.length }, request);
    return NextResponse.json({ ok: true });
  }

  if (kind === 'before_after') {
    const parsed = BeforeAfterSchema.safeParse(body);
    if (!parsed.success || !parsed.data.id) {
      return NextResponse.json({ error: 'Pair id and valid fields required' }, { status: 400 });
    }
    const p = parsed.data;
    await db
      .prepare(
        `UPDATE before_after_pairs
         SET pair_number = ?, title = ?, category = ?, description = ?, before_url = ?, after_url = ?, before_alt = ?, after_alt = ?, before_r2_key = ?, after_r2_key = ?, is_published = ?, sort_order = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .bind(
        sanitizeText(p.pairNumber, 20),
        sanitizeText(p.title, 160),
        sanitizeText(p.category, 80),
        sanitizeText(p.description, 500),
        p.beforeUrl,
        p.afterUrl,
        sanitizeText(p.beforeAlt, 240),
        sanitizeText(p.afterAlt, 240),
        sanitizeText(p.beforeR2Key, 240),
        sanitizeText(p.afterR2Key, 240),
        p.isPublished ? 1 : 0,
        p.sortOrder,
        p.id!
      )
      .run();
    await bumpContentVersionAndRevalidate(db);
    await logAudit(db, session, 'update', 'before_after_pair', p.id!, { title: p.title }, request);
    return NextResponse.json({ ok: true });
  }

  const parsed = GalleryItemSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ error: 'Gallery item id and valid fields required' }, { status: 400 });
  }
  const g = parsed.data;
  await db
    .prepare(
      `UPDATE gallery_items
       SET title = ?, media_type = ?, category = ?, description = ?, media_url = ?, poster_url = ?, alt_text = ?, r2_key = ?, mime_type = ?, file_size = ?, width = ?, height = ?, is_featured = ?, is_published = ?, sort_order = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
    .bind(
      sanitizeText(g.title, 160),
      g.mediaType,
      sanitizeText(g.category, 80),
      sanitizeText(g.description, 500),
      g.mediaUrl,
      g.posterUrl,
      sanitizeText(g.altText || g.title, 240),
      sanitizeText(g.r2Key, 240),
      sanitizeText(g.mimeType, 100),
      g.fileSize,
      g.width,
      g.height,
      g.isFeatured ? 1 : 0,
      g.isPublished ? 1 : 0,
      g.sortOrder,
      g.id!
    )
    .run();

  await bumpContentVersionAndRevalidate(db);
  await logAudit(db, session, 'update', 'gallery_item', g.id!, { title: g.title }, request);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi(request, 'manage_gallery');
  if ('error' in auth) return auth.error;
  const { db, session } = auth;

  const url = new URL(request.url);
  const id = url.searchParams.get('id') || '';
  const kind = url.searchParams.get('kind') || 'item';
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const bucket = await getMediaBucket();

  if (kind === 'before_after') {
    const existing = await db
      .prepare('SELECT before_r2_key, after_r2_key FROM before_after_pairs WHERE id = ?')
      .bind(id)
      .first<{ before_r2_key: string; after_r2_key: string }>();
    await db.prepare('DELETE FROM before_after_pairs WHERE id = ?').bind(id).run();
    if (bucket && existing) {
      if (existing.before_r2_key) await bucket.delete(existing.before_r2_key).catch(() => {});
      if (existing.after_r2_key) await bucket.delete(existing.after_r2_key).catch(() => {});
    }
    await logAudit(db, session, 'delete', 'before_after_pair', id, {}, request);
  } else {
    const existing = await db
      .prepare('SELECT r2_key FROM gallery_items WHERE id = ?')
      .bind(id)
      .first<{ r2_key: string }>();
    await db.prepare('DELETE FROM gallery_items WHERE id = ?').bind(id).run();
    if (bucket && existing?.r2_key) {
      await bucket.delete(existing.r2_key).catch(() => {});
    }
    await logAudit(db, session, 'delete', 'gallery_item', id, {}, request);
  }

  await bumpContentVersionAndRevalidate(db);
  return NextResponse.json({ ok: true });
}
