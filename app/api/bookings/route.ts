import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/env';
import {
  checkRateLimit,
  generateId,
  getClientIp,
  sanitizePhone,
  sanitizeText,
  sha256Hex,
} from '@/lib/security';

const BookingSchema = z.object({
  serviceId: z.string().max(120).nullable().optional(),
  serviceName: z.string().min(2).max(160),
  preferredDate: z.string().min(4).max(32),
  preferredTime: z.string().min(2).max(32),
  customerName: z.string().min(2).max(120),
  customerPhone: z.string().min(7).max(24),
  notes: z.string().max(500).optional().default(''),
  source: z.string().max(60).optional().default('website_modal'),
  website: z.string().max(100).optional().default(''), // honeypot anti-spam field
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const parsed = BookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please provide your valid name, phone number, service, date, and time.' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  if (input.website && input.website.trim().length > 0) {
    // Silent spam drop
    return NextResponse.json({ ok: true, id: 'accepted', duplicate: false });
  }

  const customerName = sanitizeText(input.customerName, 120);
  const customerPhone = sanitizePhone(input.customerPhone);
  const digitsOnly = customerPhone.replace(/\D/g, '');
  if (digitsOnly.length < 10 || digitsOnly.length > 15) {
    return NextResponse.json({ error: 'Please enter a valid 10-digit mobile number.' }, { status: 400 });
  }

  const serviceName = sanitizeText(input.serviceName, 160);
  const preferredDate = sanitizeText(input.preferredDate, 32);
  const preferredTime = sanitizeText(input.preferredTime, 32);
  const notes = sanitizeText(input.notes, 500);
  const source = sanitizeText(input.source, 60) || 'website_modal';
  const serviceId = input.serviceId ? sanitizeText(input.serviceId, 120) : null;

  const db = await getDb();
  if (!db) {
    return NextResponse.json({
      ok: true,
      persisted: false,
      id: generateId('bk'),
      duplicate: false,
    });
  }

  const ipHash = await sha256Hex(getClientIp(request));
  const rate = await checkRateLimit(db, `booking:${ipHash}`, 8, 600);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many booking requests. Please wait a few minutes or call +91 81979 25360.' },
      { status: 429 }
    );
  }

  const dedupeKey = await sha256Hex(
    `${digitsOnly}|${serviceName.toLowerCase()}|${preferredDate}|${preferredTime}`
  );

  const existing = await db
    .prepare(
      `SELECT id FROM bookings WHERE dedupe_key = ? AND created_at >= datetime('now', '-30 minutes') LIMIT 1`
    )
    .bind(dedupeKey)
    .first<{ id: string }>();

  if (existing) {
    return NextResponse.json({
      ok: true,
      persisted: true,
      id: existing.id,
      duplicate: true,
    });
  }

  const bookingId = generateId('bk');
  await db
    .prepare(
      `INSERT INTO bookings (id, service_id, service_name, preferred_date, preferred_time, customer_name, customer_phone, notes, source, status, ip_hash, dedupe_key, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, datetime('now'), datetime('now'))`
    )
    .bind(
      bookingId,
      serviceId,
      serviceName,
      preferredDate,
      preferredTime,
      customerName,
      customerPhone,
      notes,
      source,
      ipHash.slice(0, 24),
      dedupeKey
    )
    .run();

  return NextResponse.json({
    ok: true,
    persisted: true,
    id: bookingId,
    duplicate: false,
  });
}
