import type { Metadata } from 'next';
import type { SiteSettings } from './types';
import { getEnvValue, getRuntimeEnv } from './env';
import { FALLBACK_SITE_SETTINGS } from './seed-fallback';

const DEFAULT_PRODUCTION_DOMAIN = 'https://freshsaloon.in';
const rawSiteUrl = (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_PRODUCTION_DOMAIN).trim();
export const SITE_URL = rawSiteUrl.replace(/\/+$/, '');
export const SITE_HOST = (() => {
  try {
    return new URL(SITE_URL).hostname.toLowerCase();
  } catch {
    return 'freshsaloon.in';
  }
})();
export const SITE_ENV = (process.env.NEXT_PUBLIC_SITE_ENV || 'staging').trim();
export const IS_PRODUCTION_ENV = SITE_ENV === 'production';
export const PRODUCTION_HOSTNAMES = Array.from(
  new Set([
    SITE_HOST,
    SITE_HOST.startsWith('www.') ? SITE_HOST.slice(4) : `www.${SITE_HOST}`,
  ])
);
// Future domain migration target after domain purchase & explicit cutover approval.
export const FUTURE_MIGRATION_TARGET_DOMAIN = 'freshsalon.in';

export const SITE_LOCALE = 'en_IN';

export const ANALYTICS_CONFIG = {
  gtmContainerId: (process.env.NEXT_PUBLIC_GTM_ID || '').trim(),
  gaMeasurementId: (process.env.NEXT_PUBLIC_GA_ID || '').trim(),
  clarityProjectId: (process.env.NEXT_PUBLIC_CLARITY_ID || '').trim(),
  gscVerification: (process.env.NEXT_PUBLIC_GSC_VERIFICATION || '').trim(),
};

export interface IstOpenStatus {
  isOpen: boolean;
  label: string;
  detail: string;
}

function parseMinutes(hhmm: string, fallback: number): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return fallback;
  return Number(m[1]) * 60 + Number(m[2]);
}

function format12Hour(hhmm: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return hhmm;
  const h24 = Number(m[1]) % 24;
  const min = m[2];
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${min} ${suffix}`;
}

export function getSalonOpenStatusIST(
  settings: Pick<SiteSettings, 'openingTime' | 'closingTime'> = FALLBACK_SITE_SETTINGS,
  now: Date = new Date()
): IstOpenStatus {
  const openTimeStr = settings.openingTime || '08:30';
  const closeTimeStr = settings.closingTime || '21:00';
  const openMinutes = parseMinutes(openTimeStr, 8 * 60 + 30);
  const closeMinutes = parseMinutes(closeTimeStr, 21 * 60);
  const openLabel = format12Hour(openTimeStr);
  const closeLabel = format12Hour(closeTimeStr);

  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
    });
    const parts = formatter.formatToParts(now);
    const hourPart = Number(parts.find((p) => p.type === 'hour')?.value ?? '12') % 24;
    const minPart = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    const minutes = hourPart * 60 + minPart;
    const isOpen = minutes >= openMinutes && minutes < closeMinutes;

    return isOpen
      ? {
          isOpen: true,
          label: 'Open Now (IST)',
          detail: `Open · Closes ${closeLabel} IST`,
        }
      : {
          isOpen: false,
          label: 'Closed Now (IST)',
          detail: `Opens Daily ${openLabel} IST`,
        };
  } catch {
    return {
      isOpen: true,
      label: `Daily ${openLabel} – ${closeLabel}`,
      detail: `${openLabel} – ${closeLabel} IST`,
    };
  }
}

export interface PageMetaInput {
  title: string;
  description: string;
  path: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogAlt?: string;
  type?: 'website' | 'profile';
  noindex?: boolean;
}

export async function buildPageMetadata({
  title,
  description,
  path,
  ogTitle,
  ogDescription,
  ogImage = FALLBACK_SITE_SETTINGS.ogImageUrl,
  ogAlt = 'Fresh Salon — Fresh Unisex Saloon, Mangalore',
  type = 'website',
  noindex = false,
}: PageMetaInput): Promise<Metadata> {
  const env = await getRuntimeEnv();
  const runtimeSiteUrl = getEnvValue(env, 'NEXT_PUBLIC_SITE_URL', SITE_URL).replace(/\/+$/, '');
  const runtimeSiteEnv = getEnvValue(env, 'SITE_ENV', IS_PRODUCTION_ENV ? 'production' : 'staging');
  const isProdRuntime = runtimeSiteEnv === 'production';

  const normalizedPath = path === '/' ? '/' : `/${path.replace(/^\/+|\/+$/g, '')}`;
  const canonicalUrl = `${runtimeSiteUrl}${normalizedPath === '/' ? '' : normalizedPath}`;
  const allowIndex = isProdRuntime && !noindex;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: allowIndex
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
          },
        }
      : {
          index: false,
          follow: false,
        },
    openGraph: {
      title: ogTitle || title,
      description: ogDescription || description,
      url: canonicalUrl,
      siteName: 'Fresh Salon — Fresh Unisex Saloon',
      images: [
        {
          url: ogImage || FALLBACK_SITE_SETTINGS.ogImageUrl,
          width: 1200,
          height: 630,
          alt: ogAlt,
        },
      ],
      locale: SITE_LOCALE,
      type,
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle || title,
      description: ogDescription || description,
      images: [ogImage || FALLBACK_SITE_SETTINGS.ogImageUrl],
    },
  };
}
