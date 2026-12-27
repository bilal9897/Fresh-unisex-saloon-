import type { Metadata } from 'next';
import { getPublicSiteData, getSeoPage } from '@/lib/db';
import { buildPageMetadata } from '@/lib/site-config';
import { buildBreadcrumbListNode, buildSalonNode, buildWebPageNode, buildWebSiteNode } from '@/lib/schema';
import { ContactClient } from '@/components/salon/ContactClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoPage('/contact');
  return buildPageMetadata({
    title: seo?.title || 'Contact & Studio Location | Fresh Salon, Balmatta, Mangalore',
    description:
      seo?.metaDescription ||
      'Visit Fresh Salon (Fresh Unisex Saloon) Opposite Hotel Roopa, Balmatta Road, Hampankatta, Mangalore 575001.',
    path: '/contact',
    ogTitle: seo?.ogTitle || undefined,
    ogDescription: seo?.ogDescription || undefined,
    noindex: seo?.noindex ?? false,
  });
}

export default async function ContactPage() {
  const data = await getPublicSiteData();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildWebSiteNode(data.settings),
      buildSalonNode(data.settings),
      buildWebPageNode(data.settings, {
        path: '/contact',
        title: `Contact & Location | ${data.settings.brandName}`,
        description: `${data.settings.addressLine}, ${data.settings.locality} ${data.settings.postalCode}`,
        type: 'ContactPage',
      }),
      buildBreadcrumbListNode([
        { name: 'Home', path: '/' },
        { name: 'Contact', path: '/contact' },
      ]),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ContactClient
        settings={data.settings}
        categories={data.categories}
        services={data.services}
        packages={data.packages}
      />
    </>
  );
}
