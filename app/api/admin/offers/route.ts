import { NextResponse } from 'next/server';
import { z } from 'zod';
import { logAudit, requireAdminApi } from '@/lib/auth';
import { bumpContentVersionAndRevalidate, getAllAdminCmsData } from '@/lib/db';
import { generateId, sanitizeText } from '@/lib/security';

const OfferSchema = z.object({
  id: z.string().max(100).optional(),
  title: z.string().min(2).max(160),
  subtitle: z.string().max(300).optional().default(''),
  badge: z.string().max(60).optional().default('LIMITED OFFER'),
  discountText: z.string().max(80).optional().default(''),
  promoCode: z.string().max(40).optional().default(''),
  originalPriceInr: z.number().int().min(0).max(500000).nullable().optional().default(null),
  offerPriceInr: z.number().int().min(0).max(500000).nullable().optional().default(null),
  startsAt: z.string().max(40).nullable().optional().default(null),
  expiresAt: z.string().max(40).nullable().optional().default(null),
  showHomepageBanner: z.boolean().optional().default(true),
  isPublished: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).max(999).optional().default(0),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, 'manage_offers');
  if ('error' in auth) return auth.error;
  const cms = await getAllAdminCmsData(auth.db);
  return NextResponse.json({ offers: cms.offers });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, 'manage_offers');
  if ('error' in auth) return auth.error;
  const { db, session } = auth;

  const body = await request.json().catch(() => null);
  const parsed = OfferSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid offer' }, { status: 400 });
  }
  const o = parsed.data;
  const id = o.id || generateId('offer');

  await db
    .prepare(
      `INSERT INTO offers (id, title, subtitle, badge, discount_text, promo_code, original_price_inr, offer_price_inr, starts_at, expires_at, show_homepage_banner, is_published, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    )
    .bind(
      id,
      sanitizeText(o.title, 160),
      sanitizeText(o.subtitle, 300),
      sanitizeText(o.badge, 60),
      sanitizeText(o.discountText, 80),
      sanitizeText(o.promoCode, 40),
      o.originalPriceInr,
      o.offerPriceInr,
      o.startsAt || null,
      o.expiresAt || null,
      o.showHomepageBanner ? 1 : 0,
      o.isPublished ? 1 : 0,
      o.sortOrder
    )
    .run();

  await bumpContentVersionAndRevalidate(db);
  await logAudit(db, session, 'create', 'offer', id, { title: o.title }, request);
  return NextResponse.json({ ok: true, id });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi(request, 'manage_offers');
  if ('error' in auth) return auth.error;
  const { db, session } = auth;

  const body = await request.json().catch(() => null);
  const parsed = OfferSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ error: 'Offer id and valid fields required' }, { status: 400 });
  }
  const o = parsed.data;

  await db
    .prepare(
      `UPDATE offers
       SET title = ?, subtitle = ?, badge = ?, discount_text = ?, promo_code = ?, original_price_inr = ?, offer_price_inr = ?, starts_at = ?, expires_at = ?, show_homepage_banner = ?, is_published = ?, sort_order = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
    .bind(
      sanitizeText(o.title, 160),
      sanitizeText(o.subtitle, 300),
      sanitizeText(o.badge, 60),
      sanitizeText(o.discountText, 80),
      sanitizeText(o.promoCode, 40),
      o.originalPriceInr,
      o.offerPriceInr,
      o.startsAt || null,
      o.expiresAt || null,
      o.showHomepageBanner ? 1 : 0,
      o.isPublished ? 1 : 0,
      o.sortOrder,
      o.id!
    )
    .run();

  await bumpContentVersionAndRevalidate(db);
  await logAudit(db, session, 'update', 'offer', o.id!, { title: o.title }, request);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi(request, 'manage_offers');
  if ('error' in auth) return auth.error;
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  await auth.db.prepare('DELETE FROM offers WHERE id = ?').bind(id).run();
  await bumpContentVersionAndRevalidate(auth.db);
  await logAudit(auth.db, auth.session, 'delete', 'offer', id, {}, request);
  return NextResponse.json({ ok: true });
}
