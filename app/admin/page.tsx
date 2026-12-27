import type { Metadata } from 'next';
import { getAdminSession } from '@/lib/auth';
import { getEnvValue, getRuntimeEnv } from '@/lib/env';
import { AdminLoginCard } from '@/components/admin/AdminLoginCard';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Admin CMS | Fresh Salon',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ auth_error?: string; tab?: string; connected?: string }>;
}) {
  const [session, env, query] = await Promise.all([
    getAdminSession(),
    getRuntimeEnv(),
    searchParams,
  ]);

  const oauthConfigured = Boolean(
    getEnvValue(env, 'GOOGLE_CLIENT_ID') && getEnvValue(env, 'GOOGLE_CLIENT_SECRET')
  );

  if (!session) {
    return (
      <AdminLoginCard
        oauthConfigured={oauthConfigured}
        authError={query.auth_error || ''}
      />
    );
  }

  return (
    <AdminDashboardClient
      initialUser={{
        email: session.email,
        role: session.role,
        permissions: session.permissions,
        csrfToken: session.csrfToken,
        expiresAt: session.expiresAt,
      }}
      oauthConfigured={oauthConfigured}
      initialTab={query.tab || 'overview'}
      justConnected={query.connected === '1'}
    />
  );
}
