import { NextResponse } from 'next/server';
import { analyticsPeriod } from '@/lib/admin-analytics';
import { requireAdminApi } from '@/lib/auth';
import { getMediaBucket } from '@/lib/env';
import {
  getAdminOverviewMetrics,
  getAllAdminBookings,
  getAllAdminCmsData,
  getAllAdminGbpLogs,
  getAllAdminRedirects,
  getAllAdminUsers,
} from '@/lib/db';
import { fetchGa4Report, fetchGbpStatusAndData, fetchSearchConsoleReport } from '@/lib/google-apis';

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if ('error' in auth) return auth.error;

  const { db, session } = auth;
  const url = new URL(request.url);
  const days = analyticsPeriod(url.searchParams.get('days') || '28');

  const [overview, cms, bookings, users, redirects, gbpLogs, ga4, gsc, gbp, mediaBucket] = await Promise.all([
    getAdminOverviewMetrics(db, days),
    getAllAdminCmsData(db),
    getAllAdminBookings(db),
    session.role === 'admin' ? getAllAdminUsers(db) : Promise.resolve([]),
    getAllAdminRedirects(db),
    getAllAdminGbpLogs(db),
    fetchGa4Report(db, days),
    fetchSearchConsoleReport(db, days),
    fetchGbpStatusAndData(db),
    getMediaBucket(),
  ]);

  return NextResponse.json(
    {
      overview: {
        ...overview,
        r2Configured: Boolean(mediaBucket),
      },
      cms,
      bookings,
      users,
      redirects,
      gbpLogs,
      integrations: {
        ga4,
        gsc,
        gbp,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
