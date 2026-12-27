import { NextResponse } from 'next/server';
import { getMediaBucket } from '@/lib/env';

export async function GET(
  request: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  const { key: keySegments } = await context.params;
  const key = (keySegments || []).join('/').replace(/^\/+/, '');
  if (!key || key.includes('..')) {
    return NextResponse.json({ error: 'Invalid media key' }, { status: 400 });
  }

  const bucket = await getMediaBucket();
  if (!bucket) {
    return NextResponse.json({ error: 'R2 media bucket (FRESH_MEDIA) not configured' }, { status: 503 });
  }

  const rangeHeader = request.headers.get('range');
  const obj = await bucket.get(key, rangeHeader ? { range: request.headers } : undefined);
  if (!obj) {
    return NextResponse.json({ error: 'Media not found' }, { status: 404 });
  }

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('ETag', obj.httpEtag);
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  headers.set('X-Content-Type-Options', 'nosniff');

  return new Response(obj.body, {
    status: rangeHeader && obj.range ? 206 : 200,
    headers,
  });
}
