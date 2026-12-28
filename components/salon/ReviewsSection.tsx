'use client';

import React from 'react';
import Link from 'next/link';
import {
  Star,
  ExternalLink,
  MapPin,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { SiteSettings } from '@/lib/types';
import { trackEvent } from '@/lib/analytics';
import { GoogleLogoIcon } from './GoogleReviewButton';
import { useHorizontalCardCarousel } from './useHorizontalCardCarousel';

interface ReviewsSectionProps {
  settings: SiteSettings;
}

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({ settings }) => {
  const { reviewsSummary } = settings;
  const reviewsCarousel = useHorizontalCardCarousel({
    itemCount: reviewsSummary.items.length,
    autoRotateMs: 4200,
  });

  const faqs = [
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

  return (
    <section
      id="reviews"
      aria-label="Client Reviews"
      className="relative z-10 px-4 py-8 sm:py-12 md:py-16 sm:px-8 md:px-16 overflow-hidden section-surface-reviews"
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="w-10 h-0.5 bg-[#d4d8de]" />
            <span className="text-[11px] font-mono tracking-[0.25em] text-[#d4d8de] uppercase font-semibold block">
              CLIENT REVIEWS • {reviewsSummary.rating} ★ ({reviewsSummary.reviewCountLabel})
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-sans font-bold text-white tracking-tight leading-tight">
              What our<br />
              <span className="font-serif italic font-normal text-white/90">clients say</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={settings.mapsPlaceUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('review_click', { action: 'read', source: 'reviews_maps' })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 hover:border-bronze text-xs font-semibold text-white transition-all"
            >
              <MapPin className="h-3.5 w-3.5 text-bronze" />
              <span>View on Google Maps</span>
              <ExternalLink className="h-3 w-3 text-[#d4d8de]" />
            </a>

            <a
              href={settings.googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('review_click', { action: 'write', source: 'reviews_write' })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-bronze/40 bg-white/[0.06] hover:bg-white/15 text-xs font-semibold text-white transition-all"
            >
              <GoogleLogoIcon className="h-3.5 w-3.5" />
              <span>Write a Review on Google</span>
              <ExternalLink className="h-3 w-3 text-[#d4d8de]" />
            </a>
          </div>
        </div>

        {reviewsSummary.items.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                Swipe left or auto-rotating ({reviewsCarousel.activeIndex + 1}/{reviewsSummary.items.length})
              </p>

              {reviewsSummary.items.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={reviewsCarousel.goPrev}
                    className="ios-glass-btn-circle cursor-pointer"
                    aria-label="Previous review card"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={reviewsCarousel.goNext}
                    className="ios-glass-btn-circle cursor-pointer"
                    aria-label="Next review card"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div
              ref={reviewsCarousel.trackRef}
              {...reviewsCarousel.interactionProps}
              className="flex items-stretch gap-4 sm:gap-5 pb-2 overflow-x-auto snap-x snap-mandatory scrollbar-none ios-smooth-scroll -mx-4 px-4 sm:mx-0 sm:px-0 cursor-grab active:cursor-grabbing select-none"
            >
              {reviewsSummary.items.map((rev, idx) => (
                <article
                  key={`${rev.author}-${idx}`}
                  className="shrink-0 w-[85vw] sm:w-[360px] md:w-[400px] snap-center rounded-2xl border border-white/10 bg-[#141417] p-5 sm:p-6 flex flex-col justify-between space-y-4 shadow-xl hover:border-bronze transition-colors ios-hardware-card"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 text-amber-400">
                        {Array.from({ length: Math.min(5, Math.max(1, rev.rating)) }).map((_, s) => (
                          <Star key={s} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                      <span className="font-mono text-[10px] text-neutral-400">
                        0{idx + 1}
                      </span>
                    </div>
                    <p className="font-sans text-xs sm:text-sm text-foreground/90 leading-relaxed">
                      &ldquo;{rev.text}&rdquo;
                    </p>
                  </div>
                  <div className="pt-2 border-t border-white/10">
                    <p className="font-archivo text-xs text-white font-bold">{rev.author}</p>
                    <p className="font-mono text-[10px] text-bronze uppercase">{rev.tag}</p>
                  </div>
                </article>
              ))}
            </div>

            {reviewsSummary.items.length > 1 && (
              <div className="flex items-center justify-center gap-1 pt-1">
                {reviewsSummary.items.map((rev, idx) => (
                  <button
                    key={`dot-${rev.author}-${idx}`}
                    type="button"
                    onClick={() => reviewsCarousel.scrollToIndex(idx)}
                    aria-label={`View review ${idx + 1}`}
                    className="p-2.5 flex items-center justify-center cursor-pointer"
                  >
                    <span
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        reviewsCarousel.activeIndex === idx
                          ? 'w-6 bg-bronze'
                          : 'w-2 bg-white/30 hover:bg-white/60'
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="rounded-2xl border border-white/10 bg-[#141417] p-4 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-1">
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-bronze font-semibold">
              QUICK STUDIO ANSWERS
            </span>
            <div className="flex items-center gap-3 text-[11px] font-mono text-muted-foreground">
              <Link href="/services" className="hover:text-bronze transition-colors">Services</Link>
              <Link href="/gallery" className="hover:text-bronze transition-colors">Gallery</Link>
              <Link href="/contact" className="hover:text-bronze transition-colors">Contact</Link>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {faqs.map((faq) => (
              <details
                key={faq.q}
                className="group rounded-xl border border-white/10 bg-white/[0.02] px-4 py-2.5"
              >
                <summary className="flex items-center justify-between gap-2 cursor-pointer list-none font-sans text-xs sm:text-sm font-medium text-foreground">
                  <span>{faq.q}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-bronze shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2 font-sans text-xs text-muted-foreground leading-relaxed">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
