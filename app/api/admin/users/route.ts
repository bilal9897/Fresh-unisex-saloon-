import { NextResponse } from 'next/server';
import { z } from 'zod';
import { logAudit, requireAdminApi } from '@/lib/auth';
import { getAllAdminUsers } from '@/lib/db';
import { sanitizeText } from '@/lib/security';

const UserSchema = z.object({
  email: z.string().email().max(160),
  displayName: z.string().max(120).optional().default(''),
  role: z.enum(['admin', 'staff']),
  permissions: z
    .array(
      z.enum([
        'manage_services',
        'manage_gallery',
        'manage_offers',
        'manage_bookings',
        'manage_settings',
        'manage_seo',
        'manage_gbp',
        'manage_users',
        'manage_backups',
      ])
    )
    .optional()
    .default(['manage_bookings', 'manage_services']),
  isActive: z.boolean().optional().default(true),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, 'manage_users');
  if ('error' in auth) return auth.error;
  const users = await getAllAdminUsers(auth.db);
  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, 'manage_users');
  if ('error' in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = UserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid user' }, { status: 400 });
  }
  const u = parsed.data;
  const email = u.email.toLowerCase().trim();

  await auth.db
    .prepare(
      `INSERT INTO admin_users (email, display_name, role, permissions_json, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))
       ON CONFLICT(email) DO UPDATE SET
         display_name = excluded.display_name,
         role = excluded.role,
         permissions_json = excluded.permissions_json,
         is_active = excluded.is_active,
         updated_at = datetime('now')`
    )
    .bind(
      email,
      sanitizeText(u.displayName, 120),
      u.role,
      JSON.stringify(u.permissions),
      u.isActive ? 1 : 0
    )
    .run();

  await logAudit(auth.db, auth.session, 'upsert_user', 'admin_users', email, { role: u.role, isActive: u.isActive }, request);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi(request, 'manage_users');
  if ('error' in auth) return auth.error;
  const email = (new URL(request.url).searchParams.get('email') || '').toLowerCase().trim();
  if (!email) return NextResponse.json({ error: 'Missing email' }, { status: 400 });
  if (email === auth.session.email) {
    return NextResponse.json({ error: 'Cannot delete your own currently signed-in admin account.' }, { status: 400 });
  }

  await auth.db.prepare('DELETE FROM admin_users WHERE email = ?').bind(email).run();
  await logAudit(auth.db, auth.session, 'delete_user', 'admin_users', email, {}, request);
  return NextResponse.json({ ok: true });
}
