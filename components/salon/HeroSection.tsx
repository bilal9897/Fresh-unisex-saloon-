'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { ArrowDown, Calendar, Play, Phone, X } from 'lucide-react';
import { SiteSettings } from '@/lib/types';
import { trackEvent } from '@/lib/analytics';

interface HeroSectionProps {
  settings: SiteSettings;
  onOpenBooking: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ settings, onOpenBooking }) => {
  const [isTourOpen, setIsTourOpen] = useState(false);

  return (
    <section
      aria-label="Fresh Salon Introduction"
      className="relative min-h-[100dvh] w-full overflow-hidden section-surface-hero flex items-center justify-center"
    >
      {/* Responsive Hero Background Images */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <Image
          src={settings.heroDesktopImage || '/images/hero/hero-desktop.webp'}
          alt={`${settings.brandName} — ${settings.subBrandName} interior in ${settings.locality}`}
          fill
          priority
          fetchPriority="high"
          sizes="100vw"
          className="hidden md:block object-cover object-center opacity-70 scale-[1.02]"
        />
        <Image
          src={settings.heroMobileImage || '/images/hero/hero-mobile.webp'}
          alt={`${settings.brandName} — ${settings.subBrandName} in ${settings.locality}`}
          fill
          priority
          fetchPriority="high"
          sizes="100vw"
          className="md:hidden object-cover object-center opacity-70 scale-[1.02]"
        />
        <div className="absolute inset-x-0 top-0 h-44 scrim-top" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/45 to-[#0A0A0A]" />
      </div>

      {/* Center Luxury Hero Content */}
      <div className="relative z-20 max-w-4xl mx-auto px-5 sm:px-8 pt-24 pb-28 text-center flex flex-col items-center">
        <div className="mb-4 relative h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-white/5 border border-white/15 p-2 backdrop-blur-md shadow-2xl">
          <Image
            src={settings.logoUrl || '/images/brand/fresh-logo.webp'}
            alt={`${settings.brandName} emblem`}
            fill
            sizes="80px"
            priority
            className="object-contain p-1.5"
          />
        </div>

        <span className="eyebrow text-bronze tracking-[0.26em] mb-3">
          HAMPANKATTA • {settings.locality.toUpperCase()}
        </span>

        <h1 className="display text-6xl sm:text-8xl md:text-[7.5rem] tracking-tight text-foreground">
          {settings.brandName}
        </h1>

        <p className="mt-3 font-serif italic text-xl sm:text-2xl md:text-3xl text-white/95">
          {settings.headline}
        </p>

        <p className="mt-3 max-w-xl font-sans text-xs sm:text-sm md:text-base text-neutral-300 leading-relaxed">
          {settings.subBrandName} • {settings.subheadline}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              trackEvent('booking_click', { source: 'hero_cta' });
              onOpenBooking();
            }}
            className="ios-btn-dark-pill !py-3 !pl-5 !pr-3 text-xs sm:text-sm font-bold hover:border-bronze shadow-2xl"
          >
            <Calendar className="h-4 w-4 text-bronze" />
            <span>Book Appointment</span>
          </button>

          {settings.heroVideoUrl && (
            <button
              type="button"
              onClick={() => {
                trackEvent('gallery_item_open', { source: 'hero_watch_tour', media_type: 'video' });
                setIsTourOpen(true);
              }}
              className="btn-line !py-3 !px-5 text-xs flex items-center gap-2"
            >
              <Play className="h-3.5 w-3.5 text-bronze fill-current" />
              <span>Watch Tour</span>
            </button>
          )}

          <a
            href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}
            onClick={() => trackEvent('call_click', { source: 'hero_phone', phone_type: 'mobile' })}
            className="btn-line !py-3 !px-5 text-xs flex items-center gap-2"
          >
            <Phone className="h-3.5 w-3.5 text-bronze" />
            <span>{settings.phone}</span>
          </a>
        </div>

        <p className="mt-5 font-mono text-[10px] sm:text-xs tracking-[0.2em] uppercase text-neutral-400">
          {settings.hoursDisplay}
        </p>
      </div>

      {/* Scroll Down Cue */}
      <a
        href="#about"
        aria-label="Scroll to services and details"
        className="absolute bottom-24 sm:bottom-10 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 text-muted-foreground hover:text-white transition-colors animate-bounce"
      >
        <span className="font-mono text-[10px] tracking-[0.25em] uppercase">SCROLL</span>
        <ArrowDown className="h-4 w-4 text-bronze" />
      </a>

      {/* Salon Tour Video Lightbox */}
      {isTourOpen && settings.heroVideoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${settings.brandName} Studio Tour`}
          className="fixed inset-0 z-[70] bg-black/95 backdrop-blur-2xl flex items-center justify-center p-4"
          onClick={() => setIsTourOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl overflow-hidden border border-white/20 bg-black shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setIsTourOpen(false)}
              className="absolute top-3 right-3 z-20 h-9 w-9 rounded-full bg-black/70 border border-white/20 text-white flex items-center justify-center hover:bg-black"
              aria-label="Close tour video"
            >
              <X className="h-4 w-4" />
            </button>
            <video
              src={settings.heroVideoUrl}
              poster={settings.heroPlaceholderImage || '/images/hero/salon-placeholder.webp'}
              controls
              autoPlay
              playsInline
              className="w-full max-h-[82vh] object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
};
