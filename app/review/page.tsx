import { getPublicSiteData } from '@/lib/db';
import { FALLBACK_SITE_SETTINGS } from '@/lib/seed-fallback';
import ReviewForm from './ReviewForm';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Review your visit | Fresh Salon',
  alternates: { canonical: '/review' },
  robots: { index: false, follow: true },
};

export default async function ReviewPage() {
  const { settings, services } = await getPublicSiteData();
  const url = settings.googleReviewUrl.trim();
  const google = /^https:\/\/(?:g\.page|maps\.app\.goo\.gl|(?:www\.|maps\.|search\.)?google\.(?:com|co\.in))\//i;
  return <ReviewForm
    destination={google.test(url) ? url : FALLBACK_SITE_SETTINGS.googleReviewUrl}
    logo={settings.logoUrl || FALLBACK_SITE_SETTINGS.logoUrl}
    services={services.filter(s => s.isPublished).map(s => s.name)}
  />;
}
