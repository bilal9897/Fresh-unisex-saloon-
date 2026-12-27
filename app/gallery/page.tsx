import type { Metadata } from 'next';
import { getPublicSiteData, getSeoPage } from '@/lib/db';
import { buildPageMetadata } from '@/lib/site-config';
import { buildGalleryJsonLd } from '@/lib/schema';
import { GalleryClient } from '@/components/salon/GalleryClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoPage('/gallery');
  return buildPageMetadata({
    title: seo?.title || 'Lookbook & Work Gallery | Fresh Salon, Hampankatta, Mangalore',
    description:
      seo?.metaDescription ||
      'Explore haircuts, beard sculpting photos, before-and-after transformations, and studio reels at Fresh Salon, Mangalore.',
    path: '/gallery',
    ogTitle: seo?.ogTitle || undefined,
    ogDescription: seo?.ogDescription || undefined,
    ogImage: seo?.ogImage || undefined,
    noindex: seo?.noindex ?? false,
  });
}

export default async function GalleryPage() {
  const data = await getPublicSiteData();
  const jsonLd = buildGalleryJsonLd(data.settings, data.galleryItems);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <GalleryClient
        settings={data.settings}
        categories={data.categories}
        services={data.services}
        packages={data.packages}
        galleryItems={data.galleryItems}
        beforeAfterPairs={data.beforeAfterPairs}
      />
    </>
  );
}
