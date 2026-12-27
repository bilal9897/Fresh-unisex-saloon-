import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/env';
import { checkRateLimit, generateId, getClientIp, sanitizeText, sha256Hex } from '@/lib/security';

const TrackSchema = z.object({
  eventName: z.enum([
    'whatsapp_click',
    'call_click',
    'booking_click',
    'directions_click',
    'review_click',
    'offer_click',
    'generate_lead',
    'page_view',
    'scroll_depth',
    'engaged_time',
    'service_view',
    'service_category_filter',
    'gallery_item_open',
  ]),
  pagePath: z.string().max(200).optional().default('/'),
  source: z.string().max(100).optional().default(''),
  serviceId: z.string().max(100).optional().default(''),
  metadata: z.record(z.union([z.string(), z.number(), z.boolean()])).optional().default({}),
});

export async function POST(request: Request) {
  const db = await getDb();
  if (!db) {
    return NextResponse.json({ ok: true, persisted: false });
  }

  const ipHash = await sha256Hex(getClientIp(request));
  const rate = await checkRateLimit(db, `track:${ipHash}`, 120, 60);
  if (!rate.allowed) {
    return NextResponse.json({ ok: false, error: 'Rate limit exceeded' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = TrackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Invalid payload' }, { status: 400 });
  }

  const data = parsed.data;
  try {
    await db
      .prepare(
        `INSERT INTO analytics_events (id, event_name, page_path, source, service_id, metadata_json, session_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))`
      )
      .bind(
        generateId('evt'),
        data.eventName,
        sanitizeText(data.pagePath, 200),
        sanitizeText(data.source, 100),
        sanitizeText(data.serviceId, 100),
        JSON.stringify(data.metadata).slice(0, 1000),
        ipHash.slice(0, 24)
      )
      .run();
  } catch {
    return NextResponse.json({ ok: true, persisted: false });
  }

  return NextResponse.json({ ok: true, persisted: true });
}
