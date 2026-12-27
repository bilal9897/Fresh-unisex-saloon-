import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublicSiteData } from '@/lib/db';
import { buildPageMetadata } from '@/lib/site-config';
import { buildServiceCategoryJsonLd, FaqEntry } from '@/lib/schema';
import { ServiceLandingView } from '@/components/salon/ServiceLandingView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicSiteData();
  const category = data.categories.find((c) => c.slug === slug);
  if (!category) {
    return buildPageMetadata({
      title: 'Service Not Found | Fresh Salon',
      description: 'Requested service category could not be found.',
      path: `/services/${slug}`,
      noindex: true,
    });
  }

  return buildPageMetadata({
    title: category.seoTitle || `${category.title} in ${data.settings.locality} | ${data.settings.brandName}`,
    description: category.seoDescription || category.introText || category.subtitle,
    path: `/services/${category.slug}`,
    ogImage: category.imageUrl || undefined,
  });
}

export default async function ServiceCategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getPublicSiteData();
  const category = data.categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const categoryServices = data.services.filter((s) => s.categoryId === category.id);
  const faqs: FaqEntry[] = [
    {
      q: `Where can I book ${category.title} at ${data.settings.brandName}?`,
      a: `Visit ${data.settings.addressLine}, ${data.settings.locality} (${data.settings.hoursDisplay}), call ${data.settings.phone}, or book online.`,
    },
  ];

  const jsonLd = buildServiceCategoryJsonLd({
    settings: data.settings,
    category,
    services: categoryServices,
    faqs,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ServiceLandingView
        settings={data.settings}
        category={category}
        categoryServices={categoryServices}
        allCategories={data.categories}
        allServices={data.services}
        packages={data.packages}
      />
    </>
  );
}
