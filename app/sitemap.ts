import type { MetadataRoute } from 'next';
import { getPublicSiteData } from '@/lib/db';
import { getEnvValue, getRuntimeEnv } from '@/lib/env';
import { SITE_URL } from '@/lib/site-config';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ settings, categories, seoPages }, env] = await Promise.all([
    getPublicSiteData(),
    getRuntimeEnv(),
  ]);
  const siteUrl = getEnvValue(env, 'NEXT_PUBLIC_SITE_URL', SITE_URL).replace(/\/+$/, '');
  const seoMap = new Map(seoPages.map((p) => [p.routePath, p]));
  const lastModified = settings.updatedAt ? new Date(settings.updatedAt) : new Date();

  const baseRoutes: { path: string; changeFrequency: 'weekly' | 'monthly' | 'yearly'; priority: number }[] = [
    { path: '/', changeFrequency: 'weekly', priority: 1.0 },
    { path: '/services', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/gallery', changeFrequency: 'weekly', priority: 0.85 },
    { path: '/contact', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/privacy', changeFrequency: 'yearly', priority: 0.4 },
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const r of baseRoutes) {
    const seo = seoMap.get(r.path);
    if (seo?.noindex) continue;
    entries.push({
      url: r.path === '/' ? `${siteUrl}/` : `${siteUrl}${r.path}`,
      lastModified,
      changeFrequency: r.changeFrequency,
      priority: r.priority,
    });
  }

  for (const cat of categories) {
    if (!cat.isPublished) continue;
    const catPath = `/services/${cat.slug}`;
    const seo = seoMap.get(catPath);
    if (seo?.noindex) continue;
    entries.push({
      url: `${siteUrl}${catPath}`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.85,
    });
  }

  return entries;
}
