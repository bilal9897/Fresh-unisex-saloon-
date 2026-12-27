'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  X,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Image as ImageIcon,
  Film,
  Play,
} from 'lucide-react';
import {
  BeforeAfterRecord,
  GalleryRecord,
  PackageRecord,
  ServiceCategoryRecord,
  ServiceRecord,
  SiteSettings,
} from '@/lib/types';
import { trackEvent } from '@/lib/analytics';
import { BeforeAfterCard } from './BeforeAfterCard';
import { BookingModal } from './BookingModal';
import { Footer } from './Footer';
import { GoogleReviewButton } from './GoogleReviewButton';
import { GoogleReviewModal } from './GoogleReviewModal';

interface GalleryClientProps {
  settings: SiteSettings;
  categories: ServiceCategoryRecord[];
  services: ServiceRecord[];
  packages: PackageRecord[];
  galleryItems: GalleryRecord[];
  beforeAfterPairs: BeforeAfterRecord[];
}

export const GalleryClient: React.FC<GalleryClientProps> = ({
  settings,
  categories,
  services,
  packages,
  galleryItems,
  beforeAfterPairs,
}) => {
  const [selectedTab, setSelectedTab] = useState<'all' | 'photos' | 'reels'>('all');
  const [activeLightboxIndex, setActiveLightboxIndex] = useState<number | null>(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  const photos = galleryItems.filter((i) => i.mediaType === 'photo');
  const reels = galleryItems.filter((i) => i.mediaType === 'video');
  const photosCount = photos.length + beforeAfterPairs.length;

  const filteredItems = galleryItems.filter((i) => {
    if (selectedTab === 'photos') return i.mediaType === 'photo';
    if (selectedTab === 'reels') return i.mediaType === 'video';
    return true;
  });

  const currentItem =
    activeLightboxIndex !== null && filteredItems[activeLightboxIndex]
      ? filteredItems[activeLightboxIndex]
      : null;

  const handleNext = useCallback(() => {
    if (activeLightboxIndex === null || filteredItems.length === 0) return;
    setActiveLightboxIndex((activeLightboxIndex + 1) % filteredItems.length);
  }, [activeLightboxIndex, filteredItems.length]);

  const handlePrev = useCallback(() => {
    if (activeLightboxIndex === null || filteredItems.length === 0) return;
    setActiveLightboxIndex((activeLightboxIndex - 1 + filteredItems.length) % filteredItems.length);
  }, [activeLightboxIndex, filteredItems.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeLightboxIndex === null) return;
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'Escape') setActiveLightboxIndex(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeLightboxIndex, handleNext, handlePrev]);

  return (
    <main className="min-h-screen bg-[#0e0e10] text-foreground relative pb-12">
      <header className="sticky top-0 z-40 bg-[#0e0e10]/90 backdrop-blur-xl border-b border-white/5 px-4 py-3 sm:px-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-xs font-semibold text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </Link>

          <span className="font-serif italic text-2xl sm:text-3xl font-bold text-foreground">
            Fresh.
          </span>

          <button
            type="button"
            onClick={() => {
              trackEvent('booking_click', { source: 'gallery_header' });
              setIsBookingOpen(true);
            }}
            className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-xs font-semibold text-foreground hover:text-bronze"
          >
            Book
          </button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-3 sm:px-6 pt-6 space-y-6">
        <div className="space-y-1">
          <span className="eyebrow text-bronze text-[10px]">OUR PORTFOLIO</span>
          <h1 className="display text-4xl sm:text-5xl text-foreground">Work Gallery.</h1>
          <p className="font-sans text-xs sm:text-sm text-muted-foreground">
            Explore our master haircuts, precision beard sculpts, video reels, and studio ambiance at {settings.brandName}, {settings.locality}.
          </p>
        </div>

        <div className="flex items-center gap-2 pt-1">
          {[
            { id: 'all' as const, label: `All (${photosCount + reels.length})`, icon: null },
            { id: 'photos' as const, label: `Photos (${photosCount})`, icon: <ImageIcon className="h-3.5 w-3.5" /> },
            { id: 'reels' as const, label: `Reels (${reels.length})`, icon: <Film className="h-3.5 w-3.5" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSelectedTab(tab.id);
                setActiveLightboxIndex(null);
              }}
              className={`px-4 py-2 text-xs font-semibold rounded-full flex items-center gap-1.5 shrink-0 cursor-pointer ${
                selectedTab === tab.id
                  ? 'bg-white text-black font-bold shadow-md'
                  : 'bg-white/10 text-white/80 border border-white/10'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {beforeAfterPairs.length > 0 && (selectedTab === 'all' || selectedTab === 'photos') && (
          <section aria-label="Before and After Transformations" className="space-y-4 pt-2">
            <h2 className="display text-2xl sm:text-3xl text-foreground">Before &amp; After Transformations.</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {beforeAfterPairs.map((pair, idx) => (
                <BeforeAfterCard key={pair.id} pair={pair} totalPairs={beforeAfterPairs.length} priority={idx === 0} />
              ))}
            </div>
          </section>
        )}

        {(selectedTab === 'all' || selectedTab === 'photos') && photos.length > 0 && (
          <section aria-label="Studio Photographs" className="space-y-3 pt-2">
            <h2 className="display text-2xl sm:text-3xl text-foreground">Studio Photographs.</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {photos.map((item) => {
                const idx = filteredItems.findIndex((f) => f.id === item.id);
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      trackEvent('gallery_item_open', { source: 'gallery_page', item_id: item.id, media_type: 'photo' });
                      setActiveLightboxIndex(idx);
                    }}
                    className="relative aspect-[3/4] rounded-xl sm:rounded-2xl overflow-hidden bg-[#18181b] border border-white/10 hover:border-bronze cursor-pointer group"
                  >
                    <Image
                      src={item.mediaUrl}
                      alt={item.altText || item.title}
                      fill
                      sizes="(max-width: 640px) 50vw, 33vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white border border-white/15">
                      <Maximize2 className="h-3 w-3" />
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/95 via-black/60 to-transparent">
                      <h3 className="font-archivo text-xs sm:text-sm font-bold text-white truncate">{item.title}</h3>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {(selectedTab === 'all' || selectedTab === 'reels') && reels.length > 0 && (
          <section aria-label="Studio Reels" className="space-y-3 pt-2">
            <h2 className="display text-2xl sm:text-3xl text-foreground">Studio Video Reels.</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {reels.map((item) => {
                const idx = filteredItems.findIndex((f) => f.id === item.id);
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      trackEvent('gallery_item_open', { source: 'gallery_page', item_id: item.id, media_type: 'video' });
                      setActiveLightboxIndex(idx);
                    }}
                    className="relative aspect-[3/4] rounded-xl sm:rounded-2xl overflow-hidden bg-[#18181b] border border-white/10 hover:border-bronze cursor-pointer group"
                  >
                    <Image
                      src={item.posterUrl || '/images/hero/salon-placeholder.webp'}
                      alt={item.altText || item.title}
                      fill
                      sizes="(max-width: 640px) 50vw, 33vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/65 text-[9px] font-mono text-bronze border border-white/15 flex items-center gap-1">
                      <Play className="h-2.5 w-2.5 fill-current" />
                      <span>REEL</span>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/95 via-black/60 to-transparent">
                      <h3 className="font-archivo text-xs sm:text-sm font-bold text-white truncate">{item.title}</h3>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      <div className="pt-12">
        <Footer settings={settings} categories={categories} services={services} onOpenBooking={() => setIsBookingOpen(true)} />
      </div>

      <GoogleReviewButton isVisible={activeLightboxIndex === null && !isBookingOpen && !isReviewOpen} onClick={() => setIsReviewOpen(true)} />
      <GoogleReviewModal settings={settings} isOpen={isReviewOpen} onClose={() => setIsReviewOpen(false)} onOpenBooking={() => setIsBookingOpen(true)} />

      {currentItem && activeLightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-2xl flex flex-col justify-between"
        >
          <div className="p-4 sm:p-6 flex items-center justify-between border-b border-white/10">
            <button type="button" onClick={() => setActiveLightboxIndex(null)} className="px-3 py-1.5 rounded-full bg-white/10 text-xs text-white">
              Back
            </button>
            <span className="font-mono text-xs text-bronze">
              {activeLightboxIndex + 1} / {filteredItems.length}
            </span>
            <button type="button" onClick={() => setActiveLightboxIndex(null)} className="p-2 rounded-full bg-white/10 text-white" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center p-4">
            <button type="button" onClick={handlePrev} className="hidden sm:flex absolute left-6 p-3 rounded-full bg-black/60 border border-white/20 text-white" aria-label="Previous">
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button type="button" onClick={handleNext} className="hidden sm:flex absolute right-6 p-3 rounded-full bg-black/60 border border-white/20 text-white" aria-label="Next">
              <ChevronRight className="h-6 w-6" />
            </button>

            <div className="relative h-full w-full max-h-[72vh] max-w-4xl flex items-center justify-center">
              {currentItem.mediaType === 'video' ? (
                <video
                  src={currentItem.mediaUrl}
                  poster={currentItem.posterUrl || '/images/hero/salon-placeholder.webp'}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[72vh] max-w-full rounded-2xl object-contain"
                />
              ) : (
                <Image src={currentItem.mediaUrl} alt={currentItem.altText || currentItem.title} fill className="object-contain" />
              )}
            </div>
          </div>

          <div className="p-4 sm:p-6 border-t border-white/10 bg-black/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-archivo text-lg font-bold text-white">{currentItem.title}</h3>
              {currentItem.description && <p className="text-xs text-white/70">{currentItem.description}</p>}
            </div>
            <button
              type="button"
              onClick={() => {
                trackEvent('booking_click', { source: 'gallery_lightbox', item_id: currentItem.id });
                setActiveLightboxIndex(null);
                setIsBookingOpen(true);
              }}
              className="ios-btn-dark-pill !py-2.5 !px-5 text-xs font-semibold hover:border-bronze"
            >
              <Calendar className="h-3.5 w-3.5 text-bronze" />
              <span>Book This Style</span>
            </button>
          </div>
        </div>
      )}

      <BookingModal
        settings={settings}
        categories={categories}
        services={services}
        packages={packages}
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
      />
    </main>
  );
};
