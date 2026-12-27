'use client';

import React from 'react';
import { Sparkles, ArrowRight, Tag } from 'lucide-react';
import { OfferRecord } from '@/lib/types';
import { trackEvent } from '@/lib/analytics';

interface OffersBannerProps {
  offers: OfferRecord[];
  onBookOffer: (offerTitle: string) => void;
}

export const OffersBanner: React.FC<OffersBannerProps> = ({ offers, onBookOffer }) => {
  const bannerOffers = offers.filter((o) => o.showHomepageBanner);
  if (bannerOffers.length === 0) return null;

  return (
    <section
      aria-label="Active Salon Offers"
      className="relative z-10 px-4 pt-8 pb-4 sm:px-8 md:px-16 section-surface-heritage"
    >
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-bronze" />
          <span className="eyebrow text-bronze text-[11px]">LIMITED-TIME PROMOTIONS</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {bannerOffers.map((offer) => (
            <div
              key={offer.id}
              className="rounded-2xl border border-bronze/35 bg-[#141417]/95 p-5 shadow-xl flex flex-col justify-between space-y-4 hover:border-bronze transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 font-mono text-[10px] uppercase tracking-wider text-bronze font-bold">
                    {offer.badge || 'OFFER'}
                  </span>
                  {offer.discountText && (
                    <span className="font-mono text-xs font-bold text-emerald-400">
                      {offer.discountText}
                    </span>
                  )}
                </div>

                <h3 className="font-archivo text-lg text-white font-bold">{offer.title}</h3>
                {offer.subtitle && (
                  <p className="font-sans text-xs text-neutral-300 leading-relaxed">{offer.subtitle}</p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {offer.offerPriceInr != null && (
                    <span className="font-doto text-2xl font-extrabold text-white">
                      ₹{offer.offerPriceInr.toLocaleString('en-IN')}
                    </span>
                  )}
                  {offer.originalPriceInr != null && (
                    <span className="font-mono text-xs text-neutral-500 line-through">
                      ₹{offer.originalPriceInr.toLocaleString('en-IN')}
                    </span>
                  )}
                  {offer.promoCode && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/5 border border-white/10 font-mono text-[10px] text-bronze">
                      <Tag className="h-3 w-3" />
                      {offer.promoCode}
                    </span>
                  )}
                </div>

                {offer.expiresAt && (
                  <p className="font-mono text-[10px] text-neutral-400">
                    Valid until {new Date(offer.expiresAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  trackEvent('offer_click', { source: 'homepage_offer_banner', offer_id: offer.id });
                  onBookOffer(offer.title);
                }}
                className="ios-btn-dark-pill w-full justify-center !py-2.5 text-xs font-bold hover:border-bronze"
              >
                <span>Claim Offer &amp; Book</span>
                <ArrowRight className="h-3.5 w-3.5 text-bronze" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
