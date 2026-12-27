import { NextResponse } from 'next/server';
import { z } from 'zod';
import { logAudit, requireAdminApi } from '@/lib/auth';
import { getAllAdminRedirects } from '@/lib/db';
import { generateId, isValidHttpOrRelativeUrl, sanitizeText } from '@/lib/security';

const RedirectSchema = z.object({
  id: z.string().max(100).optional(),
  sourcePath: z.string().min(1).max(200),
  targetUrl: z.string().min(1).max(500),
  statusCode: z.union([z.literal(301), z.literal(302)]).optional().default(301),
  isActive: z.boolean().optional().default(true),
  note: z.string().max(240).optional().default(''),
});

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, 'manage_seo');
  if ('error' in auth) return auth.error;
  const redirects = await getAllAdminRedirects(auth.db);
  return NextResponse.json({ redirects });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, 'manage_seo');
  if ('error' in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = RedirectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid redirect' }, { status: 400 });
  }
  const r = parsed.data;
  if (!isValidHttpOrRelativeUrl(r.targetUrl)) {
    return NextResponse.json({ error: 'Invalid target URL' }, { status: 400 });
  }

  const sourcePath = r.sourcePath.startsWith('/') ? r.sourcePath : `/${r.sourcePath}`;
  if (sourcePath.startsWith('/admin') || sourcePath.startsWith('/api')) {
    return NextResponse.json({ error: 'Cannot redirect /admin or /api paths' }, { status: 400 });
  }

  const id = r.id || generateId('redir');
  await auth.db
    .prepare(
      `INSERT INTO redirects (id, source_path, target_url, status_code, is_active, note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
    )
    .bind(id, sourcePath, r.targetUrl, r.statusCode, r.isActive ? 1 : 0, sanitizeText(r.note, 240))
    .run();

  await logAudit(auth.db, auth.session, 'create', 'redirect', id, { sourcePath, targetUrl: r.targetUrl }, request);
  return NextResponse.json({ ok: true, id });
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApi(request, 'manage_seo');
  if ('error' in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = RedirectSchema.safeParse(body);
  if (!parsed.success || !parsed.data.id) {
    return NextResponse.json({ error: 'Redirect id and valid fields required' }, { status: 400 });
  }
  const r = parsed.data;
  if (!isValidHttpOrRelativeUrl(r.targetUrl)) {
    return NextResponse.json({ error: 'Invalid target URL' }, { status: 400 });
  }
  const sourcePath = r.sourcePath.startsWith('/') ? r.sourcePath : `/${r.sourcePath}`;

  await auth.db
    .prepare(
      `UPDATE redirects SET source_path = ?, target_url = ?, status_code = ?, is_active = ?, note = ?, updated_at = datetime('now') WHERE id = ?`
    )
    .bind(sourcePath, r.targetUrl, r.statusCode, r.isActive ? 1 : 0, sanitizeText(r.note, 240), r.id!)
    .run();

  await logAudit(auth.db, auth.session, 'update', 'redirect', r.id!, { sourcePath, isActive: r.isActive }, request);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const auth = await requireAdminApi(request, 'manage_seo');
  if ('error' in auth) return auth.error;
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  await auth.db.prepare('DELETE FROM redirects WHERE id = ?').bind(id).run();
  await logAudit(auth.db, auth.session, 'delete', 'redirect', id, {}, request);
  return NextResponse.json({ ok: true });
}
