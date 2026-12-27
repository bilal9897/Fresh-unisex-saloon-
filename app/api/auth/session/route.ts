import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { getEnvValue, getRuntimeEnv } from '@/lib/env';

export async function GET() {
  const [session, env] = await Promise.all([getAdminSession(), getRuntimeEnv()]);
  const oauthConfigured = Boolean(
    getEnvValue(env, 'GOOGLE_CLIENT_ID') && getEnvValue(env, 'GOOGLE_CLIENT_SECRET')
  );

  if (!session) {
    return NextResponse.json(
      { authenticated: false, oauthConfigured },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      oauthConfigured,
      user: {
        email: session.email,
        role: session.role,
        permissions: session.permissions,
        csrfToken: session.csrfToken,
        expiresAt: session.expiresAt,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
