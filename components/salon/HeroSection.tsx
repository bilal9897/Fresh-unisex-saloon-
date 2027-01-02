'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { SiteSettings } from '@/lib/types';
import { trackEvent } from '@/lib/analytics';

interface HeroSectionProps {
  settings: SiteSettings;
  onOpenBooking?: () => void;
  onHeroActiveChange?: (isActive: boolean) => void;
}

const DEFAULT_HEADLINE = 'Where precision meets artistry.';
const DEFAULT_SUBHEADLINE =
  'Grooming crafted for the modern individual. 15+ years of expertise. Trusted by 50k+ happy clients.';

export const HeroSection: React.FC<HeroSectionProps> = ({
  settings,
  onOpenBooking,
  onHeroActiveChange,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const isDefaultHeadline = !settings.headline || settings.headline === DEFAULT_HEADLINE;
  const description =
    !settings.subheadline || settings.subheadline === DEFAULT_SUBHEADLINE
      ? `Expert haircuts, grooming and personal care in ${settings.locality}.`
      : settings.subheadline;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !onHeroActiveChange) return;
    if (typeof IntersectionObserver === 'undefined') {
      const update = () => onHeroActiveChange(section.getBoundingClientRect().bottom > 0);
      update();
      window.addEventListener('scroll', update, { passive: true });
      return () => window.removeEventListener('scroll', update);
    }
    const observer = new IntersectionObserver(
      ([entry]) => onHeroActiveChange(entry.isIntersecting),
      { threshold: 0.01 }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [onHeroActiveChange]);

  return (
    <section
      ref={sectionRef}
      aria-label={`${settings.brandName} Introduction`}
      className="signature-hero"
    >
      {/* Both WebP assets are already optimized. Picture art direction loads
          only the matching mobile/desktop image instead of hundreds of frames. */}
      <picture className="signature-hero__picture">
        <source
          media="(min-width: 768px)"
          srcSet={settings.heroDesktopImage || '/images/hero/hero-desktop.webp'}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={settings.heroMobileImage || '/images/hero/hero-mobile.webp'}
          alt={`${settings.brandName} signature salon chair and illuminated mirror — branded design concept`}
          width={852}
          height={1846}
          loading="eager"
          fetchPriority="high"
          decoding="async"
        />
      </picture>
      <div className="signature-hero__scrim" aria-hidden="true" />

      <div className="signature-hero__content">
        <h1 className="signature-hero__title">
          {isDefaultHeadline ? (
            <>
              Made for<span className="signature-hero__line">your style.</span>
            </>
          ) : settings.headline}
        </h1>
        <p className="signature-hero__description">{description}</p>
        <div className="signature-hero__actions">
          <button
            type="button"
            className="signature-hero__button signature-hero__button--booking"
            onClick={() => {
              trackEvent('booking_click', { source: 'homepage_hero' });
              onOpenBooking?.();
            }}
          >
            <span>Book Appointment</span>
          </button>
          <Link
            href="/services"
            className="signature-hero__button signature-hero__button--services"
          >
            Services
          </Link>
        </div>
      </div>
    </section>
  );
};
