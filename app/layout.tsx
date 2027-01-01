import type { Metadata } from 'next';
import {
  Anton,
  Archivo_Black,
  Cinzel,
  Doto,
  JetBrains_Mono,
  Manrope,
  Playfair_Display,
} from 'next/font/google';
import './globals.css';
import { getEnvValue, getRuntimeEnv } from '@/lib/env';
import { ANALYTICS_CONFIG, IS_PRODUCTION_ENV, SITE_LOCALE, SITE_URL } from '@/lib/site-config';
import { AnalyticsAndConsent } from '@/components/analytics/AnalyticsAndConsent';

const anton = Anton({ weight: '400', subsets: ['latin'], variable: '--font-display', display: 'swap' });
const archivoBlack = Archivo_Black({ weight: '400', subsets: ['latin'], variable: '--font-archivo', display: 'swap', preload: false });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });
const doto = Doto({ subsets: ['latin'], variable: '--font-doto', display: 'swap', preload: false });
const playfair = Playfair_Display({ subsets: ['latin'], style: ['italic'], weight: ['600', '700'], variable: '--font-serif', display: 'swap', preload: false });
const cinzel = Cinzel({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-cinzel', display: 'swap', preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const env = await getRuntimeEnv();
  const siteUrl = getEnvValue(env, 'NEXT_PUBLIC_SITE_URL', SITE_URL).replace(/\/+$/, '');
  const siteEnv = getEnvValue(env, 'SITE_ENV', IS_PRODUCTION_ENV ? 'production' : 'staging');
  const gscVerification = getEnvValue(env, 'NEXT_PUBLIC_GSC_VERIFICATION', ANALYTICS_CONFIG.gscVerification);
  const allowIndex = siteEnv === 'production';

  return {
    metadataBase: new URL(siteUrl),
    title: 'Fresh Salon | Best Unisex Salon in Balmatta, Hampankatta, Mangalore',
    description:
      'Fresh Salon (Fresh Unisex Saloon) on Balmatta Road, Opposite Hotel Roopa, Hampankatta, Mangalore 575001. Precision haircuts, beard styling, keratin, hair botox, facials & massage. Open daily 8:30 AM – 9:00 PM.',
    alternates: { canonical: '/' },
    robots: allowIndex ? { index: true, follow: true } : { index: false, follow: false },
    ...(gscVerification ? { verification: { google: gscVerification } } : {}),
    icons: {
      icon: [
        { url: '/favicon.png', type: 'image/png' },
        { url: '/images/brand/fresh-logo.webp', type: 'image/webp' },
      ],
      apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
      shortcut: '/favicon.png',
    },
    openGraph: {
      title: 'Fresh Salon | Best Unisex Salon in Mangalore',
      description:
        'Where precision meets artistry. Grooming crafted for the modern individual in Balmatta / Hampankatta, Mangalore. Open daily 8:30 AM – 9:00 PM.',
      url: siteUrl,
      siteName: 'Fresh Salon — Fresh Unisex Saloon',
      images: [{ url: '/images/brand/fresh-og-share.jpg', width: 1200, height: 630, alt: 'Fresh Salon — Fresh Unisex Saloon, Mangalore' }],
      locale: SITE_LOCALE,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Fresh Salon | Best Unisex Salon in Mangalore',
      description: 'Precision haircuts, beard sculpting, keratin, hair botox, facials & grooming packages in Balmatta, Mangalore.',
      images: ['/images/brand/fresh-og-share.jpg'],
    },
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const env = await getRuntimeEnv();
  const runtimeAnalyticsConfig = {
    gtmContainerId: getEnvValue(env, 'NEXT_PUBLIC_GTM_ID', ANALYTICS_CONFIG.gtmContainerId),
    gaMeasurementId: getEnvValue(env, 'NEXT_PUBLIC_GA_ID', ANALYTICS_CONFIG.gaMeasurementId),
    clarityProjectId: getEnvValue(env, 'NEXT_PUBLIC_CLARITY_ID', ANALYTICS_CONFIG.clarityProjectId),
    siteUrl: getEnvValue(env, 'NEXT_PUBLIC_SITE_URL', SITE_URL),
  };

  const fontVars = [
    anton.variable,
    archivoBlack.variable,
    manrope.variable,
    jetbrainsMono.variable,
    doto.variable,
    playfair.variable,
    cinzel.variable,
  ].join(' ');

  return (
    <html lang="en-IN" className={`dark scroll-smooth ${fontVars}`}>
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-accent selection:text-background">
        {children}
        <AnalyticsAndConsent config={runtimeAnalyticsConfig} />
      </body>
    </html>
  );
}
