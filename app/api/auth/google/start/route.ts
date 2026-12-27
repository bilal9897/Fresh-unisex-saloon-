import { NextResponse } from 'next/server';
import { getAdminSession, getSessionSecret, OAUTH_STATE_COOKIE } from '@/lib/auth';
import { getEnvValue, getRuntimeEnv } from '@/lib/env';
import { generateRandomToken, hmacSign, sha256Base64Url } from '@/lib/security';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get('mode') === 'integrations' ? 'integrations' : 'login';

  const env = await getRuntimeEnv();
  const clientId = getEnvValue(env, 'GOOGLE_CLIENT_ID');
  const sessionSecret = getSessionSecret(getEnvValue(env, 'SESSION_SECRET'));

  if (!clientId || !sessionSecret) {
    return NextResponse.redirect(
      new URL('/admin?auth_error=oauth_not_configured', url.origin),
      302
    );
  }

  if (mode === 'integrations') {
    const session = await getAdminSession();
    if (!session || session.role !== 'admin') {
      return NextResponse.redirect(new URL('/admin?auth_error=admin_required', url.origin), 302);
    }
  }

  const redirectUri =
    getEnvValue(env, 'GOOGLE_REDIRECT_URI') || `${url.origin}/api/auth/google/callback`;

  const state = generateRandomToken(24);
  const codeVerifier = generateRandomToken(48);
  const codeChallenge = await sha256Base64Url(codeVerifier);

  const scopes =
    mode === 'integrations'
      ? [
          'openid',
          'email',
          'profile',
          'https://www.googleapis.com/auth/analytics.readonly',
          'https://www.googleapis.com/auth/webmasters.readonly',
          'https://www.googleapis.com/auth/business.manage',
        ].join(' ')
      : 'openid email profile';

  const statePayload = JSON.stringify({ state, codeVerifier, mode, exp: Date.now() + 600_000 });
  const encodedPayload = Buffer.from(statePayload, 'utf8').toString('base64url');
  const sig = await hmacSign(encodedPayload, sessionSecret);

  const googleUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  googleUrl.searchParams.set('client_id', clientId);
  googleUrl.searchParams.set('redirect_uri', redirectUri);
  googleUrl.searchParams.set('response_type', 'code');
  googleUrl.searchParams.set('scope', scopes);
  googleUrl.searchParams.set('state', state);
  googleUrl.searchParams.set('code_challenge', codeChallenge);
  googleUrl.searchParams.set('code_challenge_method', 'S256');
  googleUrl.searchParams.set('prompt', mode === 'integrations' ? 'consent' : 'select_account');
  if (mode === 'integrations') {
    googleUrl.searchParams.set('access_type', 'offline');
    googleUrl.searchParams.set('include_granted_scopes', 'true');
  }

  const res = NextResponse.redirect(googleUrl.toString(), 302);
  res.cookies.set(OAUTH_STATE_COOKIE, `${encodedPayload}.${sig}`, {
    httpOnly: true,
    secure: url.protocol === 'https:',
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  });
  return res;
}
