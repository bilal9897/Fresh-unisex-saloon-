import { NextResponse } from 'next/server';
import { z } from 'zod';
import { logAudit, requireAdminApi } from '@/lib/auth';
import { getAllAdminBookings } from '@/lib/db';

const UpdateBookingSchema = z.object({
  id: z.string().min(2).max(100),
  status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, 'manage_bookings');
  if ('error' in auth) return auth.error;
  const bookings = await getAllAdminBookings(auth.db);
  return NextResponse.json({ bookings });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi(request, 'manage_bookings');
  if ('error' in auth) return auth.error;
  const { db, session } = auth;

  const body = await request.json().catch(() => null);
  const parsed = UpdateBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid booking id and status required' }, { status: 400 });
  }

  await db
    .prepare(`UPDATE bookings SET status = ?, updated_at = datetime('now') WHERE id = ?`)
    .bind(parsed.data.status, parsed.data.id)
    .run();

  await logAudit(
    db,
    session,
    'update_status',
    'booking',
    parsed.data.id,
    { status: parsed.data.status },
    request
  );

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi(request, 'manage_bookings');
  if ('error' in auth) return auth.error;
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  await auth.db.prepare('DELETE FROM bookings WHERE id = ?').bind(id).run();
  await logAudit(auth.db, auth.session, 'delete', 'booking', id, {}, request);
  return NextResponse.json({ ok: true });
}
