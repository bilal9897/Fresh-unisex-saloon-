import { SITE_URL } from './site-config';
import {
  GalleryRecord,
  OfferRecord,
  PackageRecord,
  ServiceCategoryRecord,
  ServiceRecord,
  SiteSettings,
} from './types';

export interface BreadcrumbCrumb {
  name: string;
  path: string;
}

export interface FaqEntry {
  q: string;
  a: string;
}

const fullUrl = (path: string) =>
  path === '/' ? SITE_URL : `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;

function toIso8601Utc(raw?: string): string {
  if (!raw) return '2026-12-27T00:00:00Z';
  const normalized = raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`;
  const ms = Date.parse(normalized);
  return Number.isNaN(ms) ? '2026-12-27T00:00:00Z' : new Date(ms).toISOString();
}

export function buildWebSiteNode(settings: SiteSettings) {
  return {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: SITE_URL,
    name: settings.brandName,
    alternateName: settings.subBrandName,
    description: `${settings.headline} ${settings.subheadline}`,
    inLanguage: 'en-IN',
    publisher: {
      '@id': `${SITE_URL}/#salon`,
    },
  };
}

export function buildSalonNode(settings: SiteSettings) {
  return {
    '@type': ['BeautySalon', 'HairSalon', 'LocalBusiness'],
    '@id': `${SITE_URL}/#salon`,
    name: settings.brandName,
    alternateName: [settings.subBrandName, 'Fresh Saloon'],
    description: settings.aboutSummary,
    url: SITE_URL,
    telephone: settings.phone,
    ...(settings.email ? { email: settings.email } : {}),
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: settings.phone,
        contactType: 'reservations',
        areaServed: 'IN',
        availableLanguage: ['English', 'Hindi', 'Kannada', 'Tulu'],
      },
    ],
    priceRange: '₹₹',
    currenciesAccepted: 'INR',
    paymentAccepted: 'Cash, Credit Card, UPI, Google Pay, PhonePe',
    logo: fullUrl(settings.logoUrl),
    image: fullUrl(settings.ogImageUrl),
    hasMap: settings.mapsPlaceUrl,
    sameAs: [settings.instagramUrl, settings.googleReviewUrl].filter(Boolean),
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings.addressLine,
      addressLocality: settings.locality,
      addressRegion: settings.region,
      postalCode: settings.postalCode,
      addressCountry: settings.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: settings.latitude,
      longitude: settings.longitude,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
          'Sunday',
        ],
        opens: settings.openingTime,
        closes: settings.closingTime,
      },
    ],
    areaServed: {
      '@type': 'City',
      name: settings.locality,
    },
  };
}

export function buildWebPageNode(
  settings: SiteSettings,
  {
    path,
    title,
    description,
    type = 'WebPage',
  }: {
    path: string;
    title: string;
    description: string;
    type?: 'WebPage' | 'CollectionPage' | 'ContactPage';
  }
) {
  const url = fullUrl(path);
  return {
    '@type': type,
    '@id': `${url}#webpage`,
    url,
    name: title,
    description,
    inLanguage: 'en-IN',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    about: { '@id': `${SITE_URL}/#salon` },
  };
}

export function buildBreadcrumbListNode(crumbs: BreadcrumbCrumb[], idSuffix = 'breadcrumb') {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${fullUrl(crumbs[crumbs.length - 1]?.path || '/')}#${idSuffix}`,
    itemListElement: crumbs.map((crumb, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: crumb.name,
      item: fullUrl(crumb.path),
    })),
  };
}

export function buildFaqPageNode(faqs: FaqEntry[], path: string) {
  return {
    '@type': 'FAQPage',
    '@id': `${fullUrl(path)}#faq`,
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };
}

export function buildServicesCatalogNode(
  categories: ServiceCategoryRecord[],
  services: ServiceRecord[],
  packages: PackageRecord[],
  offers: OfferRecord[] = []
) {
  const categoryMap = new Map(categories.map((c) => [c.id, c.title]));
  const items: Record<string, unknown>[] = [];

  for (const svc of services) {
    items.push({
      '@type': 'Offer',
      itemOffered: {
        '@type': 'Service',
        name: svc.name,
        description: svc.description,
        category: categoryMap.get(svc.categoryId) || 'Salon Service',
      },
      price: svc.priceInr,
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      url: `${SITE_URL}/services`,
    });
  }

  for (const pkg of packages) {
    items.push({
      '@type': 'Offer',
      itemOffered: {
        '@type': 'Service',
        name: pkg.name,
        description: pkg.description,
        category: 'Grooming Packages',
      },
      price: pkg.priceInr,
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      url: `${SITE_URL}/services#packages`,
    });
  }

  for (const offer of offers) {
    if (offer.offerPriceInr != null) {
      items.push({
        '@type': 'Offer',
        name: offer.title,
        description: offer.subtitle || offer.discountText,
        price: offer.offerPriceInr,
        priceCurrency: 'INR',
        ...(offer.expiresAt ? { priceValidUntil: offer.expiresAt.slice(0, 10) } : {}),
        availability: 'https://schema.org/InStock',
      });
    }
  }

  return {
    '@type': 'OfferCatalog',
    '@id': `${SITE_URL}/services#catalog`,
    name: 'Fresh Salon Services & Pricing Menu',
    itemListElement: items,
  };
}

export function buildHomeJsonLd(params: {
  settings: SiteSettings;
  categories: ServiceCategoryRecord[];
  services: ServiceRecord[];
  packages: PackageRecord[];
  activeOffers: OfferRecord[];
}) {
  const { settings, categories, services, packages, activeOffers } = params;
  const homeFaqs: FaqEntry[] = [
    {
      q: `Where is ${settings.brandName} located in ${settings.locality}?`,
      a: `${settings.addressLine}, ${settings.locality}, ${settings.region} ${settings.postalCode}. Walk-ins and online reservations are welcome.`,
    },
    {
      q: `What are ${settings.brandName}'s daily opening hours?`,
      a: `${settings.hoursDisplay}.`,
    },
    {
      q: `Is ${settings.brandName} (${settings.subBrandName}) suitable for both men and women?`,
      a: `Yes. ${settings.subBrandName} offers haircuts, beard sculpting, shaving, hair keratin, smoothening, hair botox, facials, and relaxing massage services for men, women, and kids.`,
    },
    {
      q: 'How can I book an appointment or package?',
      a: `Book directly through our website form, tap WhatsApp (+${settings.whatsappNumber}), or call ${settings.phone}.`,
    },
  ];
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildWebSiteNode(settings),
      {
        ...buildSalonNode(settings),
        hasOfferCatalog: buildServicesCatalogNode(categories, services, packages, activeOffers),
      },
      buildWebPageNode(settings, {
        path: '/',
        title: `${settings.brandName} | Best Unisex Salon in ${settings.locality}`,
        description: settings.aboutSummary,
      }),
      buildBreadcrumbListNode([{ name: 'Home', path: '/' }]),
      buildFaqPageNode(homeFaqs, '/'),
    ],
  };
}

export function buildServicesDirectoryJsonLd(params: {
  settings: SiteSettings;
  categories: ServiceCategoryRecord[];
  services: ServiceRecord[];
  packages: PackageRecord[];
  activeOffers: OfferRecord[];
  faqs: FaqEntry[];
}) {
  const { settings, categories, services, packages, activeOffers, faqs } = params;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildWebSiteNode(settings),
      {
        ...buildSalonNode(settings),
        hasOfferCatalog: buildServicesCatalogNode(categories, services, packages, activeOffers),
      },
      buildWebPageNode(settings, {
        path: '/services',
        title: `Services & Pricing | ${settings.brandName}`,
        description: `Verified service menu and package rates at ${settings.brandName} (${settings.subBrandName}), ${settings.locality}.`,
        type: 'CollectionPage',
      }),
      buildBreadcrumbListNode([
        { name: 'Home', path: '/' },
        { name: 'Services & Pricing', path: '/services' },
      ]),
      ...(faqs.length ? [buildFaqPageNode(faqs, '/services')] : []),
    ],
  };
}

export function buildServiceCategoryJsonLd(params: {
  settings: SiteSettings;
  category: ServiceCategoryRecord;
  services: ServiceRecord[];
  faqs: FaqEntry[];
}) {
  const { settings, category, services, faqs } = params;
  const path = `/services/${category.slug}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildWebSiteNode(settings),
      buildSalonNode(settings),
      buildWebPageNode(settings, {
        path,
        title: category.seoTitle || `${category.title} | ${settings.brandName}`,
        description: category.seoDescription || category.introText,
      }),
      buildBreadcrumbListNode([
        { name: 'Home', path: '/' },
        { name: 'Services', path: '/services' },
        { name: category.title, path },
      ]),
      {
        '@type': 'Service',
        '@id': `${fullUrl(path)}#service`,
        name: category.title,
        serviceType: category.title,
        description: category.introText || category.subtitle,
        provider: { '@id': `${SITE_URL}/#salon` },
        areaServed: { '@type': 'City', name: settings.locality },
        offers: services.map((svc) => ({
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: svc.name,
            description: svc.description,
          },
          price: svc.priceInr,
          priceCurrency: 'INR',
          availability: 'https://schema.org/InStock',
        })),
      },
      ...(faqs.length ? [buildFaqPageNode(faqs, path)] : []),
    ],
  };
}

export function buildGalleryJsonLd(settings: SiteSettings, galleryItems: GalleryRecord[]) {
  const videoObjects = galleryItems
    .filter((i) => i.mediaType === 'video')
    .map((item) => ({
      '@type': 'VideoObject',
      '@id': `${SITE_URL}/gallery#video-${item.id}`,
      name: item.title,
      description: item.description || item.altText || item.title,
      thumbnailUrl: fullUrl(item.posterUrl || settings.ogImageUrl),
      contentUrl: fullUrl(item.mediaUrl),
      uploadDate: toIso8601Utc(settings.updatedAt),
      publisher: { '@id': `${SITE_URL}/#salon` },
    }));

  return {
    '@context': 'https://schema.org',
    '@graph': [
      buildWebSiteNode(settings),
      buildSalonNode(settings),
      {
        '@type': ['CollectionPage', 'ImageGallery'],
        '@id': `${SITE_URL}/gallery#webpage`,
        url: `${SITE_URL}/gallery`,
        name: `Lookbook & Work Gallery | ${settings.brandName}`,
        description: `Haircuts, beard sculpting, hair treatments, and studio reels at ${settings.brandName} (${settings.subBrandName}), ${settings.locality}.`,
        isPartOf: { '@id': `${SITE_URL}/#website` },
        publisher: { '@id': `${SITE_URL}/#salon` },
        hasPart: videoObjects.map((v) => ({ '@id': v['@id'] })),
      },
      ...videoObjects,
      buildBreadcrumbListNode([
        { name: 'Home', path: '/' },
        { name: 'Work Gallery', path: '/gallery' },
      ]),
    ],
  };
}
