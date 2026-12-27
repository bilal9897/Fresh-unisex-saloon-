import { NextResponse } from 'next/server';
import { logAudit, requireAdminApi } from '@/lib/auth';
import { getEnvValue, getMediaBucket, getRuntimeEnv } from '@/lib/env';
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  checkRateLimit,
  generateRandomToken,
  sanitizeSlug,
  verifyMagicBytes,
} from '@/lib/security';

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, 'manage_gallery');
  if ('error' in auth) return auth.error;
  const { db, session } = auth;

  const rate = await checkRateLimit(db, `upload:${session.email}`, 40, 600);
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Upload rate limit reached. Try again shortly.' }, { status: 429 });
  }

  const bucket = await getMediaBucket();
  if (!bucket) {
    return NextResponse.json(
      { error: 'Cloudflare R2 bucket (FRESH_MEDIA) is not configured in this environment.' },
      { status: 503 }
    );
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: 'Multipart form-data required' }, { status: 400 });
  }

  const file = formData.get('file');
  const folder = sanitizeSlug(formData.get('folder') || 'gallery', 'gallery');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Missing uploaded file' }, { status: 400 });
  }

  const spec = ALLOWED_UPLOAD_MIME_TYPES[file.type];
  if (!spec) {
    return NextResponse.json(
      { error: 'Unsupported file type. Allowed: WebP, AVIF, JPEG, PNG, MP4, WebM.' },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > spec.maxBytes) {
    return NextResponse.json(
      { error: `File size exceeds limit (${Math.round(spec.maxBytes / (1024 * 1024))} MB max).` },
      { status: 400 }
    );
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (!verifyMagicBytes(bytes, file.type)) {
    return NextResponse.json(
      { error: 'File signature mismatch. Upload rejected for security.' },
      { status: 400 }
    );
  }

  const baseName = sanitizeSlug(file.name.replace(/\.[^.]+$/, ''), 'media');
  const key = `${folder}/${Date.now()}-${generateRandomToken(6)}-${baseName}.${spec.ext}`;

  await bucket.put(key, buffer, {
    httpMetadata: {
      contentType: file.type,
      cacheControl: 'public, max-age=31536000, immutable',
    },
    customMetadata: {
      uploadedBy: session.email,
      originalName: file.name.slice(0, 120),
    },
  });

  const env = await getRuntimeEnv();
  const publicBase = getEnvValue(env, 'NEXT_PUBLIC_MEDIA_BASE_URL').replace(/\/+$/, '');
  const mediaUrl = publicBase ? `${publicBase}/${key}` : `/api/media/${key}`;

  await logAudit(
    db,
    session,
    'upload_media',
    'r2_object',
    key,
    { mimeType: file.type, fileSize: file.size },
    request
  );

  return NextResponse.json({
    ok: true,
    r2Key: key,
    mediaUrl,
    mediaType: spec.kind,
    mimeType: file.type,
    fileSize: file.size,
  });
}
