import type { Metadata } from 'next';
import { getPublicSiteData, getSeoPage } from '@/lib/db';
import { buildPageMetadata } from '@/lib/site-config';
import { buildHomeJsonLd } from '@/lib/schema';
import { HomeClient } from '@/components/salon/HomeClient';
import { AuraBackground } from '@/components/salon/AuraBackground';
import { MarqueeTicker } from '@/components/salon/MarqueeTicker';
import { AboutSection } from '@/components/salon/AboutSection';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoPage('/');
  return buildPageMetadata({
    title: seo?.title || 'Fresh Salon | Best Unisex Salon in Balmatta, Hampankatta, Mangalore',
    description:
      seo?.metaDescription ||
      'Fresh Salon (Fresh Unisex Saloon) in Balmatta, Hampankatta, Mangalore. Open daily 8:30 AM – 9:00 PM.',
    path: '/',
    ogTitle: seo?.ogTitle || undefined,
    ogDescription: seo?.ogDescription || undefined,
    ogImage: seo?.ogImage || undefined,
    noindex: seo?.noindex ?? false,
  });
}

export default async function HomePage() {
  const data = await getPublicSiteData();
  const jsonLd = buildHomeJsonLd({
    settings: data.settings,
    categories: data.categories,
    services: data.services,
    packages: data.packages,
    activeOffers: data.activeOffers,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomeClient
        settings={data.settings}
        categories={data.categories}
        services={data.services}
        packages={data.packages}
        activeOffers={data.activeOffers}
        galleryItems={data.galleryItems}
        auraSlot={<AuraBackground />}
        marqueeSlot={
          <MarqueeTicker
            brandName={data.settings.brandName}
            subBrandName={data.settings.subBrandName}
            locality={`${data.settings.landmark} • ${data.settings.locality}`}
            hoursDisplay={data.settings.hoursDisplay}
          />
        }
        aboutSlot={<AboutSection settings={data.settings} />}
      />
    </>
  );
}
