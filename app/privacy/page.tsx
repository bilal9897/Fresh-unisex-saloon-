import type { Metadata } from 'next';
import { getPublicSiteData, getSeoPage } from '@/lib/db';
import { buildPageMetadata } from '@/lib/site-config';
import { buildBreadcrumbListNode, buildSalonNode, buildWebPageNode, buildWebSiteNode } from '@/lib/schema';
import { PrivacyClient } from '@/components/salon/PrivacyClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoPage('/privacy');
  return buildPageMetadata({
    title: seo?.title || 'Privacy Policy & Cookie Preferences | Fresh Salon, Mangalore',
    description:
      seo?.metaDescription ||
      'Privacy notice, cookie consent controls, and analytics disclosures for Fresh Salon (https://freshsalon.in).',
    path: '/privacy',
    noindex: seo?.noindex ?? false,
  });
}

export default async function PrivacyPage() {
  const data = await getPublicSiteData();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildWebSiteNode(data.settings),
      buildSalonNode(data.settings),
      buildWebPageNode(data.settings, {
        path: '/privacy',
        title: `Privacy Policy | ${data.settings.brandName}`,
        description: 'Privacy notice and cookie consent preferences for Fresh Salon.',
      }),
      buildBreadcrumbListNode([
        { name: 'Home', path: '/' },
        { name: 'Privacy Policy', path: '/privacy' },
      ]),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PrivacyClient
        settings={data.settings}
        categories={data.categories}
        services={data.services}
        packages={data.packages}
      />
    </>
  );
}
