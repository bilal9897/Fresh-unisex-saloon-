import type { Metadata } from 'next';
import { getPublicSiteData, getSeoPage } from '@/lib/db';
import { buildPageMetadata } from '@/lib/site-config';
import { buildServicesDirectoryJsonLd, FaqEntry } from '@/lib/schema';
import { ServicesClient } from '@/components/salon/ServicesClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoPage('/services');
  return buildPageMetadata({
    title: seo?.title || 'Services & Pricing | Fresh Salon — Fresh Unisex Saloon, Mangalore',
    description:
      seo?.metaDescription ||
      'Explore haircuts, shaving, hair treatments (Keratin, Botox, Smoothening), face & skin, massage, and grooming packages at Fresh Salon, Mangalore.',
    path: '/services',
    ogTitle: seo?.ogTitle || undefined,
    ogDescription: seo?.ogDescription || undefined,
    ogImage: seo?.ogImage || undefined,
    noindex: seo?.noindex ?? false,
  });
}

export default async function ServicesPage() {
  const data = await getPublicSiteData();
  const faqs: FaqEntry[] = [
    {
      q: `What are ${data.settings.brandName}'s opening hours?`,
      a: `${data.settings.hoursDisplay} at ${data.settings.addressLine}, ${data.settings.locality}.`,
    },
    {
      q: 'Do you offer package deals and grooming combos?',
      a: 'Yes, we offer Essential Groom (₹249), Premium Groom (₹699), and Complete Makeover (₹999) packages alongside individual services.',
    },
  ];

  const jsonLd = buildServicesDirectoryJsonLd({
    settings: data.settings,
    categories: data.categories,
    services: data.services,
    packages: data.packages,
    activeOffers: data.activeOffers,
    faqs,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ServicesClient
        settings={data.settings}
        categories={data.categories}
        services={data.services}
        packages={data.packages}
        activeOffers={data.activeOffers}
      />
    </>
  );
}
