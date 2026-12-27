import { NextResponse } from 'next/server';
import { getDb, getMediaBucket } from '@/lib/env';

export async function GET() {
  const [db, r2] = await Promise.all([getDb(), getMediaBucket()]);
  let dbHealthy = false;
  if (db) {
    try {
      await db.prepare('SELECT 1 AS ok').first();
      dbHealthy = true;
    } catch {
      dbHealthy = false;
    }
  }

  return NextResponse.json(
    {
      ok: true,
      service: 'fresh-salon',
      dbConnected: dbHealthy,
      r2Connected: Boolean(r2),
      timestamp: new Date().toISOString(),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
