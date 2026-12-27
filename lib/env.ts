import { getCloudflareContext } from '@opennextjs/cloudflare';

export interface CloudflareBindings {
  DB?: D1Database;
  FRESH_MEDIA?: R2Bucket;
  ASSETS?: Fetcher;
  SITE_ENV?: string;
  PRODUCTION_DOMAIN?: string;
  OLD_DOMAIN?: string;
  DOMAIN_MIGRATION_REDIRECTS_ENABLED?: string;
  ADMIN_ALLOWED_EMAILS?: string;
  SESSION_SECRET?: string;
  OAUTH_ENCRYPTION_KEY?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GOOGLE_REDIRECT_URI?: string;
  GA4_PROPERTY_ID?: string;
  GSC_SITE_URL?: string;
  GBP_ACCOUNT_ID?: string;
  GBP_LOCATION_ID?: string;
  NEXT_PUBLIC_SITE_URL?: string;
  NEXT_PUBLIC_SITE_ENV?: string;
  NEXT_PUBLIC_GTM_ID?: string;
  NEXT_PUBLIC_GA_ID?: string;
  NEXT_PUBLIC_CLARITY_ID?: string;
  NEXT_PUBLIC_GSC_VERIFICATION?: string;
  NEXT_PUBLIC_MEDIA_BASE_URL?: string;
}

export async function getRuntimeEnv(): Promise<CloudflareBindings> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    return (ctx?.env ?? {}) as unknown as CloudflareBindings;
  } catch {
    return {} as CloudflareBindings;
  }
}

export function getEnvValue(
  env: CloudflareBindings,
  key: keyof CloudflareBindings,
  fallback = ''
): string {
  const fromCf = env[key];
  if (typeof fromCf === 'string' && fromCf.trim()) return fromCf.trim();
  const fromProc = process.env[key as string];
  if (typeof fromProc === 'string' && fromProc.trim()) return fromProc.trim();
  return fallback;
}

export async function getDb(): Promise<D1Database | null> {
  const env = await getRuntimeEnv();
  return env.DB ?? null;
}

export async function getMediaBucket(): Promise<R2Bucket | null> {
  const env = await getRuntimeEnv();
  return env.FRESH_MEDIA ?? null;
}
