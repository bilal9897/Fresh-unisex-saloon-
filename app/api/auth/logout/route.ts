import { NextResponse } from 'next/server';
import {
  ADMIN_SESSION_COOKIE,
  getAdminSession,
  logAudit,
  revokeCurrentSession,
} from '@/lib/auth';
import { getDb } from '@/lib/env';
import { constantTimeEqual } from '@/lib/security';

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (session) {
    const csrfHeader = request.headers.get('x-csrf-token') || '';
    if (!csrfHeader || !constantTimeEqual(csrfHeader, session.csrfToken)) {
      return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
    }
    const db = await getDb();
    if (db) {
      await logAudit(db, session, 'logout', 'admin_sessions', session.email, {}, request);
    }
    await revokeCurrentSession();
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_SESSION_COOKIE);
  return res;
}
