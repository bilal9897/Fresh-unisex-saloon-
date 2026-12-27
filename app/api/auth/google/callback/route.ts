import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  ADMIN_SESSION_COOKIE,
  createAdminSession,
  getAdminSession,
  getAllowedAdminEmails,
  getSessionSecret,
  logAudit,
  OAUTH_STATE_COOKIE,
} from '@/lib/auth';
import { getDb, getEnvValue, getRuntimeEnv } from '@/lib/env';
import { saveGoogleIntegrationTokens } from '@/lib/google-apis';
import { constantTimeEqual, getClientIp, hmacVerify } from '@/lib/security';
import { AdminPermission, AdminRole } from '@/lib/types';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const errorParam = url.searchParams.get('error');
  if (errorParam) {
    return NextResponse.redirect(
      new URL(`/admin?auth_error=${encodeURIComponent(errorParam)}`, url.origin),
      302
    );
  }

  const code = url.searchParams.get('code') || '';
  const state = url.searchParams.get('state') || '';
  if (!code || !state) {
    return NextResponse.redirect(new URL('/admin?auth_error=missing_code', url.origin), 302);
  }

  const env = await getRuntimeEnv();
  const sessionSecret = getSessionSecret(getEnvValue(env, 'SESSION_SECRET'));
  const clientId = getEnvValue(env, 'GOOGLE_CLIENT_ID');
  const clientSecret = getEnvValue(env, 'GOOGLE_CLIENT_SECRET');
  const redirectUri =
    getEnvValue(env, 'GOOGLE_REDIRECT_URI') || `${url.origin}/api/auth/google/callback`;

  if (!sessionSecret || !clientId || !clientSecret) {
    return NextResponse.redirect(new URL('/admin?auth_error=oauth_not_configured', url.origin), 302);
  }

  const cookieStore = await cookies();
  const rawStateCookie = cookieStore.get(OAUTH_STATE_COOKIE)?.value || '';
  if (!rawStateCookie.includes('.')) {
    return NextResponse.redirect(new URL('/admin?auth_error=invalid_state', url.origin), 302);
  }

  const [encodedPayload, sig] = rawStateCookie.split('.', 2);
  const validSig = await hmacVerify(encodedPayload, sig, sessionSecret);
  if (!validSig) {
    return NextResponse.redirect(new URL('/admin?auth_error=invalid_state_sig', url.origin), 302);
  }

  let parsedState: { state: string; codeVerifier: string; mode: string; exp: number };
  try {
    parsedState = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    return NextResponse.redirect(new URL('/admin?auth_error=bad_state_payload', url.origin), 302);
  }

  if (parsedState.exp < Date.now() || !constantTimeEqual(parsedState.state, state)) {
    return NextResponse.redirect(new URL('/admin?auth_error=state_mismatch', url.origin), 302);
  }

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
      code_verifier: parsedState.codeVerifier,
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(new URL('/admin?auth_error=token_exchange_failed', url.origin), 302);
  }

  const tokenJson = (await tokenRes.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
  };
  if (!tokenJson.access_token) {
    return NextResponse.redirect(new URL('/admin?auth_error=missing_access_token', url.origin), 302);
  }

  const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
  });
  if (!userRes.ok) {
    return NextResponse.redirect(new URL('/admin?auth_error=userinfo_failed', url.origin), 302);
  }

  const userInfo = (await userRes.json()) as {
    email?: string;
    email_verified?: boolean;
    name?: string;
  };
  const email = (userInfo.email || '').toLowerCase().trim();
  if (!email || userInfo.email_verified !== true) {
    return NextResponse.redirect(new URL('/admin?auth_error=unverified_email', url.origin), 302);
  }

  const db = await getDb();
  if (!db) {
    return NextResponse.redirect(new URL('/admin?auth_error=db_unavailable', url.origin), 302);
  }

  if (parsedState.mode === 'integrations') {
    const activeSession = await getAdminSession();
    if (!activeSession || activeSession.role !== 'admin') {
      return NextResponse.redirect(new URL('/admin?auth_error=admin_required', url.origin), 302);
    }
    const saved = await saveGoogleIntegrationTokens(db, {
      accountEmail: email,
      accessToken: tokenJson.access_token,
      refreshToken: tokenJson.refresh_token,
      scopes: tokenJson.scope || '',
      expiresInSeconds: tokenJson.expires_in ?? 3600,
    });
    await logAudit(
      db,
      { email: activeSession.email, role: activeSession.role },
      'connect_google_integrations',
      'oauth_tokens',
      email,
      { scopes: tokenJson.scope || '', saved },
      request
    );
    const res = NextResponse.redirect(new URL('/admin?tab=gbp&connected=1', url.origin), 302);
    res.cookies.delete(OAUTH_STATE_COOKIE);
    return res;
  }

  // Admin / Staff Allowlist Verification
  const allowedEnvEmails = await getAllowedAdminEmails();
  const dbUser = await db
    .prepare('SELECT email, role, permissions_json, is_active FROM admin_users WHERE email = ?')
    .bind(email)
    .first<{ email: string; role: AdminRole; permissions_json: string; is_active: number }>();

  let role: AdminRole | null = null;
  let permissions: AdminPermission[] = [];

  if (dbUser && dbUser.is_active === 1) {
    role = dbUser.role;
    try {
      permissions = JSON.parse(dbUser.permissions_json) as AdminPermission[];
    } catch {
      permissions = [];
    }
  } else if (!dbUser && allowedEnvEmails.has(email)) {
    role = 'admin';
    permissions = [
      'manage_services',
      'manage_gallery',
      'manage_offers',
      'manage_bookings',
      'manage_settings',
      'manage_seo',
      'manage_gbp',
      'manage_users',
      'manage_backups',
    ];
    await db
      .prepare(
        `INSERT INTO admin_users (email, display_name, role, permissions_json, is_active, created_at, updated_at)
         VALUES (?, ?, 'admin', ?, 1, datetime('now'), datetime('now'))`
      )
      .bind(email, userInfo.name || 'Fresh Salon Admin', JSON.stringify(permissions))
      .run();
  }

  if (!role) {
    await logAudit(
      db,
      { email, role: 'unauthorized' },
      'login_denied',
      'admin_users',
      email,
      { reason: 'not_in_allowlist' },
      request
    );
    const denied = NextResponse.redirect(new URL('/admin?auth_error=unauthorized_email', url.origin), 302);
    denied.cookies.delete(OAUTH_STATE_COOKIE);
    return denied;
  }

  const created = await createAdminSession({
    email,
    role,
    permissions,
    ipAddress: getClientIp(request),
    userAgent: request.headers.get('user-agent') || '',
  });
  if (!created) {
    return NextResponse.redirect(new URL('/admin?auth_error=session_failed', url.origin), 302);
  }

  await logAudit(db, { email, role }, 'login_success', 'admin_sessions', email, {}, request);

  const res = NextResponse.redirect(new URL('/admin', url.origin), 302);
  res.cookies.delete(OAUTH_STATE_COOKIE);
  res.cookies.set(ADMIN_SESSION_COOKIE, created.cookieValue, {
    httpOnly: true,
    secure: url.protocol === 'https:',
    sameSite: 'lax',
    path: '/',
    maxAge: 12 * 3600,
  });
  return res;
}
