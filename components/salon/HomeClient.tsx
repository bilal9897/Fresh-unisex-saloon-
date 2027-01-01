'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { AuraBackground } from './AuraBackground';
import { Header } from './Header';
import { HeroSection } from './HeroSection';
import { MarqueeTicker } from './MarqueeTicker';
import { OffersBanner } from './OffersBanner';
import { AboutSection } from './AboutSection';
import { FloatingBottomBar } from './FloatingBottomBar';
import { GoogleReviewButton } from './GoogleReviewButton';
import {
  GalleryRecord,
  OfferRecord,
  PackageRecord,
  ServiceCategoryRecord,
  ServiceRecord,
  SiteSettings,
} from '@/lib/types';

const ServicesSection = dynamic(() => import('./ServicesSection').then((m) => m.ServicesSection));
const GallerySection = dynamic(() => import('./GallerySection').then((m) => m.GallerySection));
const ReviewsSection = dynamic(() => import('./ReviewsSection').then((m) => m.ReviewsSection));
const Footer = dynamic(() => import('./Footer').then((m) => m.Footer));
const GoogleReviewModal = dynamic(
  () => import('./GoogleReviewModal').then((m) => m.GoogleReviewModal),
  { ssr: false }
);
const BookingModal = dynamic(() => import('./BookingModal').then((m) => m.BookingModal), {
  ssr: false,
});

interface HomeClientProps {
  settings: SiteSettings;
  categories: ServiceCategoryRecord[];
  services: ServiceRecord[];
  packages: PackageRecord[];
  activeOffers: OfferRecord[];
  galleryItems: GalleryRecord[];
}

export const HomeClient: React.FC<HomeClientProps> = ({
  settings,
  categories,
  services,
  packages,
  activeOffers,
  galleryItems,
}) => {
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [isInHero, setIsInHero] = useState(true);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [selectedServiceLabel, setSelectedServiceLabel] = useState<string | null>(null);

  const isAnyModalOpen = isBookingOpen || isReviewOpen || isMediaModalOpen;

  const openBooking = (serviceId: string | null = null, serviceLabel: string | null = null) => {
    setSelectedServiceId(serviceId);
    setSelectedServiceLabel(serviceLabel);
    setIsBookingOpen(true);
  };

  return (
    <main id="top" className="relative min-h-screen bg-background text-foreground">
      <AuraBackground />
      <Header settings={settings} onOpenBooking={() => openBooking()} isHidden={isAnyModalOpen} />

      <HeroSection
        settings={settings}
        onOpenBooking={() => openBooking()}
        onHeroActiveChange={setIsInHero}
      />

      <MarqueeTicker
        brandName={settings.brandName}
        subBrandName={settings.subBrandName}
        locality={`${settings.landmark} • ${settings.locality}`}
        hoursDisplay={settings.hoursDisplay}
      />

      <OffersBanner
        offers={activeOffers}
        onBookOffer={(title) => openBooking(null, `Offer: ${title}`)}
      />

      <AboutSection settings={settings} />

      <div style={{ contentVisibility: 'auto', containIntrinsicSize: '0 650px' }}>
        <ServicesSection
          settings={settings}
          categories={categories}
          services={services}
          packages={packages}
          onSelectService={(id, name) => openBooking(id, name)}
        />
      </div>

      <div style={{ contentVisibility: 'auto', containIntrinsicSize: '0 600px' }}>
        <GallerySection
          settings={settings}
          galleryItems={galleryItems}
          onOpenBooking={() => openBooking()}
          onModalStateChange={setIsMediaModalOpen}
        />
      </div>

      <div style={{ contentVisibility: 'auto', containIntrinsicSize: '0 550px' }}>
        <ReviewsSection settings={settings} />
      </div>

      <div style={{ contentVisibility: 'auto', containIntrinsicSize: '0 750px' }}>
        <Footer
          settings={settings}
          categories={categories}
          services={services}
          onOpenBooking={() => openBooking()}
        />
      </div>

      <FloatingBottomBar
        settings={settings}
        onOpenBooking={() => openBooking()}
        isVisible={isInHero && !isAnyModalOpen}
      />

      <GoogleReviewButton
        isVisible={!isInHero && !isAnyModalOpen}
        onClick={() => setIsReviewOpen(true)}
      />

      {isBookingOpen && (
        <BookingModal
          isOpen={isBookingOpen}
          onClose={() => setIsBookingOpen(false)}
          settings={settings}
          categories={categories}
          services={services}
          packages={packages}
          initialServiceId={selectedServiceId}
          initialServiceLabel={selectedServiceLabel}
        />
      )}

      {isReviewOpen && (
        <GoogleReviewModal
          isOpen={isReviewOpen}
          onClose={() => setIsReviewOpen(false)}
          settings={settings}
        />
      )}
    </main>
  );
};
