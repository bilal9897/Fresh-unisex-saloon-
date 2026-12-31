'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Calendar, MapPin, Phone } from 'lucide-react';
import {
  PackageRecord,
  ServiceCategoryRecord,
  ServiceRecord,
  SiteSettings,
} from '@/lib/types';
import { trackEvent } from '@/lib/analytics';
import { AuraBackground } from './AuraBackground';
import { Header } from './Header';
import { Footer } from './Footer';
import { BookingModal } from './BookingModal';

interface ServiceLandingViewProps {
  settings: SiteSettings;
  category: ServiceCategoryRecord;
  categoryServices: ServiceRecord[];
  allCategories: ServiceCategoryRecord[];
  allServices: ServiceRecord[];
  packages: PackageRecord[];
}

export const ServiceLandingView: React.FC<ServiceLandingViewProps> = ({
  settings,
  category,
  categoryServices,
  allCategories,
  allServices,
  packages,
}) => {
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(
    categoryServices[0]?.id || null
  );
  const [selectedServiceLabel, setSelectedServiceLabel] = useState<string | null>(
    categoryServices[0]?.name || category.title
  );

  useEffect(() => {
    trackEvent('service_view', {
      page_path: `/services/${category.slug}`,
      service_slug: category.slug,
    });
  }, [category.slug]);

  const handleBook = (id: string | null, name: string | null) => {
    trackEvent('booking_click', {
      source: 'service_landing',
      service_slug: category.slug,
      service_id: id || '',
      service_name: name || '',
    });
    setSelectedServiceId(id);
    setSelectedServiceLabel(name);
    setIsBookingOpen(true);
  };

  const phoneHref = `tel:${settings.phone.replace(/[^\d+]/g, '')}`;

  return (
    <main className="min-h-screen bg-background text-foreground relative">
      <AuraBackground />
      <Header settings={settings} onOpenBooking={() => handleBook(null, category.title)} isHidden={isBookingOpen} />

      <div className="pt-28 sm:pt-36 pb-20 px-4 sm:px-8 md:px-16 max-w-6xl mx-auto space-y-10 relative z-10">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-between gap-2 border-b border-border/30 pb-3.5 text-xs font-mono text-muted-foreground">
          <div className="flex items-center gap-2">
            <Link href="/" className="hover:text-foreground inline-flex items-center gap-1.5">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <span className="opacity-40">/</span>
            <Link href="/services" className="hover:text-foreground">Services</Link>
            <span className="opacity-40">/</span>
            <span className="text-bronze">{category.title}</span>
          </div>
          <span className="eyebrow text-[10px] text-bronze">{settings.locality.toUpperCase()}</span>
        </nav>

        <section className="space-y-5 max-w-4xl">
          <span className="eyebrow text-bronze block">{category.badge || category.title.toUpperCase()}</span>
          <h1 className="display text-4xl sm:text-6xl md:text-7xl text-foreground leading-[0.94]">
            {category.title} in {settings.locality}.
          </h1>
          <p className="font-sans text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed max-w-3xl">
            {category.introText || category.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleBook(categoryServices[0]?.id || null, categoryServices[0]?.name || category.title)}
              className="ios-btn-dark-pill !py-2.5 !pl-5 !pr-4 text-xs sm:text-sm font-semibold hover:border-bronze"
            >
              <Calendar className="h-4 w-4 text-bronze" />
              <span>Book {category.title}</span>
            </button>

            <a
              href={phoneHref}
              onClick={() => trackEvent('call_click', { source: 'service_landing', service_slug: category.slug, phone_type: 'mobile' })}
              className="px-4 py-2.5 rounded-full bg-white/[0.04] hover:bg-white/10 border border-white/15 hover:border-bronze text-xs sm:text-sm font-mono text-foreground inline-flex items-center gap-2"
            >
              <Phone className="h-3.5 w-3.5 text-bronze" />
              <span>{settings.phone}</span>
            </a>
          </div>
        </section>

        <section aria-label={`${category.title} Rates`} className="rounded-2xl border border-white/10 bg-[#141417] p-5 sm:p-7 space-y-4 shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-archivo text-xl text-foreground font-bold">{category.title} Rate Card</h2>
            <span className="font-mono text-xs text-bronze">{categoryServices.length} items</span>
          </div>

          <div className="divide-y divide-white/5">
            {categoryServices.map((svc) => (
              <div key={svc.id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="font-sans text-sm sm:text-base font-semibold text-foreground">{svc.name}</h3>
                  {svc.description && (
                    <p className="font-sans text-xs text-muted-foreground mt-0.5">{svc.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleBook(svc.id, svc.name)}
                  className="font-mono text-sm font-bold text-bronze hover:text-white px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/10 border border-white/10 shrink-0 cursor-pointer"
                >
                  {svc.priceDisplay}
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {category.suitableFor && (
            <div className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-2">
              <span className="font-mono text-[10px] uppercase text-bronze">WHO IT SUITS</span>
              <h2 className="font-archivo text-base text-white">Suitability</h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{category.suitableFor}</p>
            </div>
          )}
          {category.expectationText && (
            <div className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-2">
              <span className="font-mono text-[10px] uppercase text-bronze">IN CHAIR</span>
              <h2 className="font-archivo text-base text-white">What to Expect</h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{category.expectationText}</p>
            </div>
          )}
          {category.aftercareText && (
            <div className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-2">
              <span className="font-mono text-[10px] uppercase text-bronze">MAINTENANCE</span>
              <h2 className="font-archivo text-base text-white">Aftercare</h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{category.aftercareText}</p>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-bronze">
              EXPLORE OTHER TREATMENTS
            </span>
            <div className="flex items-center gap-3 text-[11px] font-mono text-muted-foreground">
              <Link href="/gallery" className="hover:text-bronze transition-colors">Work Gallery</Link>
              <Link href="/contact" className="hover:text-bronze transition-colors">Contact &amp; Map</Link>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {allCategories
              .filter((c) => c.id !== category.id && c.isPublished)
              .map((c) => (
                <Link
                  key={c.id}
                  href={`/services/${c.slug}`}
                  className="px-3.5 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/10 border border-white/10 hover:border-bronze text-xs font-mono text-foreground transition-colors"
                >
                  {c.title}
                </Link>
              ))}
          </div>
        </section>

        <div className="rounded-2xl border border-white/10 bg-[#141417] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono text-bronze">
              <MapPin className="h-3.5 w-3.5" />
              <span>{settings.addressLine}, {settings.locality} {settings.postalCode}</span>
            </div>
            <p className="text-xs text-muted-foreground">{settings.hoursDisplay}</p>
          </div>
          <Link href="/services" className="ios-btn-dark-pill !py-2.5 !px-5 text-xs font-semibold hover:border-bronze shrink-0">
            <span>All Services</span>
            <ArrowRight className="h-3.5 w-3.5 text-bronze" />
          </Link>
        </div>
      </div>

      <Footer settings={settings} categories={allCategories} services={allServices} onOpenBooking={() => handleBook(null, category.title)} />

      <BookingModal
        settings={settings}
        categories={allCategories}
        services={allServices}
        packages={packages}
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        initialServiceId={selectedServiceId}
        initialServiceLabel={selectedServiceLabel}
      />
    </main>
  );
};
