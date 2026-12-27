'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, Clock, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import { PackageRecord, ServiceCategoryRecord, ServiceRecord, SiteSettings } from '@/lib/types';
import { getSalonOpenStatusIST, IstOpenStatus } from '@/lib/site-config';
import { trackEvent } from '@/lib/analytics';
import { AuraBackground } from './AuraBackground';
import { Header } from './Header';
import { Footer } from './Footer';
import { BookingModal } from './BookingModal';

interface ContactClientProps {
  settings: SiteSettings;
  categories: ServiceCategoryRecord[];
  services: ServiceRecord[];
  packages: PackageRecord[];
}

export const ContactClient: React.FC<ContactClientProps> = ({
  settings,
  categories,
  services,
  packages,
}) => {
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [istStatus, setIstStatus] = useState<IstOpenStatus>({
    isOpen: true,
    label: settings.hoursDisplay,
    detail: settings.hoursDisplay,
  });

  useEffect(() => {
    setIstStatus(getSalonOpenStatusIST(settings));
  }, [settings]);

  const phoneHref = `tel:${settings.phone.replace(/[^\d+]/g, '')}`;
  const whatsappUrl = `https://wa.me/${settings.whatsappNumber}`;

  return (
    <main className="min-h-screen bg-background text-foreground relative">
      <AuraBackground />
      <Header settings={settings} onOpenBooking={() => setIsBookingOpen(true)} isHidden={isBookingOpen} />

      <div className="pt-28 sm:pt-36 pb-20 px-4 sm:px-8 md:px-16 max-w-6xl mx-auto space-y-10 relative z-10">
        <nav aria-label="Breadcrumb" className="flex items-center justify-between border-b border-border/30 pb-3.5 text-xs font-mono text-muted-foreground">
          <Link href="/" className="hover:text-foreground inline-flex items-center gap-1.5">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Home</span>
          </Link>
          <span className="eyebrow text-[10px] text-bronze">{settings.locality.toUpperCase()} • {settings.postalCode}</span>
        </nav>

        <section className="space-y-4 max-w-3xl">
          <span className="eyebrow text-bronze block">VISIT {settings.brandName.toUpperCase()}</span>
          <h1 className="display text-4xl sm:text-6xl text-foreground">Contact &amp; Studio Location.</h1>
          <p className="font-sans text-sm sm:text-base text-muted-foreground leading-relaxed">
            Visit {settings.subBrandName} at {settings.addressLine}, {settings.locality}. Walk-ins are welcome daily ({settings.hoursDisplay}), or reserve online and via WhatsApp.
          </p>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#141417] p-6 space-y-5 shadow-2xl flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="eyebrow text-[10px] text-bronze">STUDIO DETAILS</span>
                <span className={`inline-flex items-center gap-1.5 text-xs font-mono ${istStatus.isOpen ? 'text-emerald-400' : 'text-amber-300'}`}>
                  <Clock className="h-3.5 w-3.5" />
                  <span>{istStatus.label}</span>
                </span>
              </div>

              <div>
                <h2 className="font-archivo text-xl text-white font-bold">{settings.subBrandName}</h2>
                <p className="font-sans text-sm text-foreground/90 mt-1">
                  {settings.addressLine}, {settings.locality}, {settings.region} {settings.postalCode}
                </p>
                <p className="font-mono text-xs text-bronze mt-1">{settings.hoursDisplay}</p>
              </div>

              <a
                href={phoneHref}
                onClick={() => trackEvent('call_click', { source: 'contact_card', phone_type: 'mobile' })}
                className="block p-3.5 rounded-xl bg-white/[0.03] border border-white/10 hover:border-bronze"
              >
                <span className="font-mono text-[10px] uppercase text-muted-foreground block">Phone</span>
                <span className="font-mono text-base font-bold text-white inline-flex items-center gap-2 mt-0.5">
                  <Phone className="h-4 w-4 text-bronze" />
                  <span>{settings.phone}</span>
                </span>
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_click', { source: 'contact_card' })}
                className="ios-btn-dark-pill justify-center !py-2.5 text-xs font-semibold hover:border-bronze"
              >
                <MessageCircle className="h-4 w-4 text-emerald-400" />
                <span>WhatsApp Salon</span>
                <ArrowRight className="h-3.5 w-3.5 text-bronze" />
              </a>
              <a
                href={settings.mapsPlaceUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('directions_click', { source: 'contact_card' })}
                className="ios-btn-dark-pill justify-center !py-2.5 text-xs font-semibold hover:border-bronze"
              >
                <Navigation className="h-3.5 w-3.5 text-bronze" />
                <span>Get Directions</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-bronze" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-white/10 bg-[#131316] min-h-[320px] shadow-2xl">
            <iframe
              title={`${settings.subBrandName} Location Map`}
              src={settings.mapsEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              style={{ border: 0, filter: 'invert(90%) hue-rotate(180deg) brightness(85%) contrast(110%)' }}
              className="w-full h-full min-h-[320px]"
            />
            <a
              href={settings.mapsPlaceUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('directions_click', { source: 'contact_map_badge' })}
              className="absolute top-3 left-3 ios-btn-dark-pill !py-1.5 !px-3 text-[11px] font-semibold backdrop-blur-md"
            >
              <MapPin className="h-3 w-3 text-bronze" />
              <span>{settings.landmark}, {settings.locality}</span>
            </a>
          </div>
        </section>
      </div>

      <Footer settings={settings} categories={categories} services={services} onOpenBooking={() => setIsBookingOpen(true)} />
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
