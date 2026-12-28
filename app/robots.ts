import type { MetadataRoute } from 'next';
import { getEnvValue, getRuntimeEnv } from '@/lib/env';
import { IS_PRODUCTION_ENV, SITE_URL } from '@/lib/site-config';

export const dynamic = 'force-dynamic';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const env = await getRuntimeEnv();
  const siteUrl = getEnvValue(env, 'NEXT_PUBLIC_SITE_URL', SITE_URL).replace(/\/+$/, '');
  const siteEnv = getEnvValue(env, 'SITE_ENV', IS_PRODUCTION_ENV ? 'production' : 'staging');
  const isProd = siteEnv === 'production';

  if (!isProd) {
    return {
      rules: [
        {
          userAgent: '*',
          disallow: '/',
        },
      ],
    };
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/admin/', '/api/', '/_next/'],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
