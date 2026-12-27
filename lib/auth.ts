import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getDb, getEnvValue, getRuntimeEnv } from './env';
import {
  generateId,
  generateRandomToken,
  getClientIp,
  hmacSign,
  hmacVerify,
  sha256Hex,
  constantTimeEqual,
} from './security';
import { AdminPermission, AdminRole, AdminSession } from './types';

export const ADMIN_SESSION_COOKIE = 'fresh_admin_session';
export const OAUTH_STATE_COOKIE = 'fresh_oauth_state';
const SESSION_TTL_HOURS = 12;

export function getSessionSecret(envSecret: string): string {
  if (envSecret && envSecret.length >= 16) return envSecret;
  if (process.env.NODE_ENV !== 'production') {
    return 'fresh-salon-local-dev-ephemeral-secret-change-in-prod';
  }
  return '';
}

export async function getAllowedAdminEmails(): Promise<Set<string>> {
  const env = await getRuntimeEnv();
  const raw = getEnvValue(env, 'ADMIN_ALLOWED_EMAILS', 'freshsaloon9257@gmail.com');
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

export async function createAdminSession(params: {
  email: string;
  role: AdminRole;
  permissions: AdminPermission[];
  ipAddress: string;
  userAgent: string;
}): Promise<{ cookieValue: string; session: AdminSession } | null> {
  const db = await getDb();
  const env = await getRuntimeEnv();
  const secret = getSessionSecret(getEnvValue(env, 'SESSION_SECRET'));
  if (!db || !secret) return null;

  const rawToken = generateRandomToken(32);
  const idHash = await sha256Hex(rawToken);
  const csrfToken = generateRandomToken(24);
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 3600 * 1000).toISOString();
  const ipHash = await sha256Hex(params.ipAddress);

  await db
    .prepare(
      `INSERT INTO admin_sessions (id_hash, email, role, permissions_json, csrf_token, expires_at, ip_hash, user_agent, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
    )
    .bind(
      idHash,
      params.email.toLowerCase(),
      params.role,
      JSON.stringify(params.permissions),
      csrfToken,
      expiresAt,
      ipHash,
      params.userAgent.slice(0, 200)
    )
    .run();

  await db
    .prepare(`UPDATE admin_users SET last_login_at = datetime('now'), updated_at = datetime('now') WHERE email = ?`)
    .bind(params.email.toLowerCase())
    .run();

  const sig = await hmacSign(rawToken, secret);
  return {
    cookieValue: `${rawToken}.${sig}`,
    session: {
      email: params.email.toLowerCase(),
      role: params.role,
      permissions: params.permissions,
      csrfToken,
      expiresAt,
    },
  };
}

export async function getAdminSession(): Promise<AdminSession | null> {
  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!rawCookie || !rawCookie.includes('.')) return null;

    const [rawToken, sig] = rawCookie.split('.', 2);
    const env = await getRuntimeEnv();
    const secret = getSessionSecret(getEnvValue(env, 'SESSION_SECRET'));
    if (!secret) return null;

    const validSig = await hmacVerify(rawToken, sig, secret);
    if (!validSig) return null;

    const db = await getDb();
    if (!db) return null;

    const idHash = await sha256Hex(rawToken);
    const row = await db
      .prepare(
        `SELECT s.email, s.role, s.permissions_json, s.csrf_token, s.expires_at, u.is_active
         FROM admin_sessions s
         JOIN admin_users u ON u.email = s.email
         WHERE s.id_hash = ?`
      )
      .bind(idHash)
      .first<{
        email: string;
        role: AdminRole;
        permissions_json: string;
        csrf_token: string;
        expires_at: string;
        is_active: number;
      }>();

    if (!row || row.is_active !== 1) return null;
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      await db.prepare('DELETE FROM admin_sessions WHERE id_hash = ?').bind(idHash).run();
      return null;
    }

    let permissions: AdminPermission[] = [];
    try {
      permissions = JSON.parse(row.permissions_json) as AdminPermission[];
    } catch {
      permissions = [];
    }

    return {
      email: row.email,
      role: row.role,
      permissions,
      csrfToken: row.csrf_token,
      expiresAt: row.expires_at,
    };
  } catch {
    return null;
  }
}

export async function revokeCurrentSession(): Promise<void> {
  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    if (!rawCookie || !rawCookie.includes('.')) return;
    const [rawToken] = rawCookie.split('.', 2);
    const db = await getDb();
    if (!db) return;
    const idHash = await sha256Hex(rawToken);
    await db.prepare('DELETE FROM admin_sessions WHERE id_hash = ?').bind(idHash).run();
  } catch {
    // Ignore errors during logout cleanup
  }
}

export function hasPermission(session: AdminSession, permission?: AdminPermission): boolean {
  if (session.role === 'admin') return true;
  if (!permission) return true;
  return session.permissions.includes(permission);
}

export async function requireAdminApi(
  request: Request,
  requiredPermission?: AdminPermission
): Promise<{ session: AdminSession; db: D1Database } | { error: NextResponse }> {
  const session = await getAdminSession();
  if (!session) {
    return {
      error: NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 }),
    };
  }

  if (!hasPermission(session, requiredPermission)) {
    return {
      error: NextResponse.json({ error: 'Forbidden. Insufficient permissions.' }, { status: 403 }),
    };
  }

  // Enforce Origin + CSRF token on all state-changing admin requests
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const origin = request.headers.get('origin');
    const reqUrl = new URL(request.url);
    if (origin) {
      try {
        const originUrl = new URL(origin);
        if (originUrl.host !== reqUrl.host) {
          return {
            error: NextResponse.json({ error: 'Cross-origin request blocked.' }, { status: 403 }),
          };
        }
      } catch {
        return { error: NextResponse.json({ error: 'Invalid Origin header.' }, { status: 403 }) };
      }
    }

    const csrfHeader = request.headers.get('x-csrf-token') || '';
    if (!csrfHeader || !constantTimeEqual(csrfHeader, session.csrfToken)) {
      return {
        error: NextResponse.json({ error: 'Invalid or missing CSRF token.' }, { status: 403 }),
      };
    }
  }

  const db = await getDb();
  if (!db) {
    return {
      error: NextResponse.json({ error: 'Database binding (DB) unavailable.' }, { status: 503 }),
    };
  }

  return { session, db };
}

export async function logAudit(
  db: D1Database,
  actor: { email: string; role: string },
  action: string,
  entityType: string,
  entityId: string,
  details: Record<string, unknown>,
  request?: Request
): Promise<void> {
  try {
    const ipHash = request ? await sha256Hex(getClientIp(request)) : '';
    await db
      .prepare(
        `INSERT INTO audit_logs (id, actor_email, actor_role, action, entity_type, entity_id, details_json, ip_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
      )
      .bind(
        generateId('audit'),
        actor.email,
        actor.role,
        action,
        entityType,
        entityId,
        JSON.stringify(details).slice(0, 2000),
        ipHash
      )
      .run();
  } catch {
    // Do not break business mutations if audit insert fails
  }
}
