'use client';

import React, { useState, useEffect } from 'react';
import { AuraBackground } from './AuraBackground';
import { Header } from './Header';
import { HeroSection } from './HeroSection';
import { MarqueeTicker } from './MarqueeTicker';
import { OffersBanner } from './OffersBanner';
import { AboutSection } from './AboutSection';
import { ServicesSection } from './ServicesSection';
import { GallerySection } from './GallerySection';
import { ReviewsSection } from './ReviewsSection';
import { Footer } from './Footer';
import { FloatingBottomBar } from './FloatingBottomBar';
import { GoogleReviewButton } from './GoogleReviewButton';
import { GoogleReviewModal } from './GoogleReviewModal';
import { BookingModal } from './BookingModal';
import {
  GalleryRecord,
  OfferRecord,
  PackageRecord,
  ServiceCategoryRecord,
  ServiceRecord,
  SiteSettings,
} from '@/lib/types';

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

  useEffect(() => {
    const onScroll = () => setIsInHero(window.scrollY < window.innerHeight * 0.75);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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

      <HeroSection settings={settings} onOpenBooking={() => openBooking()} />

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

      <ServicesSection
        settings={settings}
        categories={categories}
        services={services}
        packages={packages}
        onSelectService={(id, name) => openBooking(id, name)}
      />

      <GallerySection
        settings={settings}
        galleryItems={galleryItems}
        onOpenBooking={() => openBooking()}
        onModalStateChange={setIsMediaModalOpen}
      />

      <ReviewsSection settings={settings} />

      <Footer
        settings={settings}
        categories={categories}
        services={services}
        onOpenBooking={() => openBooking()}
      />

      <FloatingBottomBar
        settings={settings}
        onOpenBooking={() => openBooking()}
        isVisible={isInHero && !isAnyModalOpen}
      />

      <GoogleReviewButton
        isVisible={!isInHero && !isAnyModalOpen}
        onClick={() => setIsReviewOpen(true)}
      />

      <GoogleReviewModal
        settings={settings}
        isOpen={isReviewOpen}
        onClose={() => setIsReviewOpen(false)}
        onOpenBooking={() => openBooking()}
      />

      <BookingModal
        settings={settings}
        categories={categories}
        services={services}
        packages={packages}
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        initialServiceId={selectedServiceId}
        initialServiceLabel={selectedServiceLabel}
      />
    </main>
  );
};
