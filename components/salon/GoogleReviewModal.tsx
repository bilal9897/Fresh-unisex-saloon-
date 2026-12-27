'use client';

import React, { useEffect } from 'react';
import { X, CheckCircle, ExternalLink, Calendar, MapPin } from 'lucide-react';
import { GoogleLogoIcon } from './GoogleReviewButton';
import { SiteSettings } from '@/lib/types';
import { trackEvent } from '@/lib/analytics';

interface GoogleReviewModalProps {
  settings: SiteSettings;
  isOpen: boolean;
  onClose: () => void;
  onOpenBooking?: () => void;
}

export const GoogleReviewModal: React.FC<GoogleReviewModalProps> = ({
  settings,
  isOpen,
  onClose,
  onOpenBooking,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Google Customer Reviews"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg rounded-2xl sm:rounded-3xl bg-[#121215] border border-white/15 p-5 sm:p-7 text-foreground shadow-2xl space-y-6"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white/5 border border-white/10">
              <GoogleLogoIcon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-sans font-bold text-sm sm:text-base text-white flex items-center gap-1.5">
                <span>Google Customer Reviews</span>
                <CheckCircle className="h-4 w-4 text-emerald-400" />
              </h3>
              <p className="text-[11px] font-mono text-muted-foreground">
                {settings.brandName} • {settings.locality}, {settings.region}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-muted-foreground hover:text-white"
            aria-label="Close review dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#18181d] p-4 sm:p-5 space-y-3">
          <span className="eyebrow text-[10px] text-bronze block">
            {settings.reviewsSummary.rating} ★ ({settings.reviewsSummary.reviewCountLabel} REVIEWS)
          </span>
          <p className="font-sans text-sm font-semibold text-white">{settings.subBrandName}</p>
          <p className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-bronze shrink-0" />
            <span>{settings.addressLine}, {settings.locality} {settings.postalCode}</span>
          </p>
          <a
            href={settings.mapsPlaceUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('review_click', { action: 'read', source: 'review_modal' })}
            className="inline-flex items-center gap-1.5 text-xs font-mono text-bronze hover:underline pt-1"
          >
            <span>Open on Google Maps</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row gap-2.5">
          <a
            href={settings.googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackEvent('review_click', { action: 'write', source: 'review_modal' })}
            className="ios-btn-dark-pill flex-1 !py-3 !px-4 text-xs font-semibold justify-center hover:border-bronze flex items-center gap-2"
          >
            <GoogleLogoIcon className="h-4 w-4" />
            <span>Write a Review</span>
            <ExternalLink className="h-3.5 w-3.5 text-bronze" />
          </a>

          {onOpenBooking && (
            <button
              type="button"
              onClick={() => {
                trackEvent('booking_click', { source: 'review_modal' });
                onClose();
                onOpenBooking();
              }}
              className="flex-1 py-3 px-4 rounded-full border border-white/15 bg-white/[0.04] hover:border-bronze text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
            >
              <Calendar className="h-3.5 w-3.5 text-bronze" />
              <span>Book Appointment</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
