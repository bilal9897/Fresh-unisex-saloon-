'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck, MessageCircle, BarChart3, EyeOff, SlidersHorizontal } from 'lucide-react';
import { PackageRecord, ServiceCategoryRecord, ServiceRecord, SiteSettings } from '@/lib/types';
import { trackEvent } from '@/lib/analytics';
import {
  applyConsentPreference,
  CONSENT_CHANGE_EVENT,
  getStoredConsent,
  hasGlobalPrivacyControl,
} from '@/lib/consent';
import { AuraBackground } from './AuraBackground';
import { SITE_URL } from '@/lib/site-config';
import { Header } from './Header';
import { Footer } from './Footer';
import { BookingModal } from './BookingModal';

interface PrivacyClientProps {
  settings: SiteSettings;
  categories: ServiceCategoryRecord[];
  services: ServiceRecord[];
  packages: PackageRecord[];
}

export const PrivacyClient: React.FC<PrivacyClientProps> = ({
  settings,
  categories,
  services,
  packages,
}) => {
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState<boolean | null>(null);
  const [gpcActive, setGpcActive] = useState(false);

  useEffect(() => {
    setGpcActive(hasGlobalPrivacyControl());
    const stored = getStoredConsent();
    setAnalyticsEnabled(stored ? stored.analytics : null);

    const onConsentChange = (e: Event) => {
      const detail = (e as CustomEvent<{ analytics: boolean }>).detail;
      if (detail && typeof detail.analytics === 'boolean') {
        setAnalyticsEnabled(detail.analytics);
      }
    };
    window.addEventListener(CONSENT_CHANGE_EVENT, onConsentChange);
    return () => window.removeEventListener(CONSENT_CHANGE_EVENT, onConsentChange);
  }, []);

  const handleToggleConsent = (granted: boolean) => {
    applyConsentPreference(granted);
    setAnalyticsEnabled(granted);
  };

  return (
    <main className="min-h-screen bg-background text-foreground relative">
      <AuraBackground />
      <Header settings={settings} onOpenBooking={() => setIsBookingOpen(true)} isHidden={isBookingOpen} />

      <div className="pt-28 sm:pt-36 pb-20 px-4 sm:px-8 md:px-16 max-w-4xl mx-auto space-y-8 relative z-10">
        <nav aria-label="Breadcrumb" className="flex items-center justify-between border-b border-border/30 pb-3.5 text-xs font-mono text-muted-foreground">
          <Link href="/" className="hover:text-foreground inline-flex items-center gap-1.5">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Home</span>
          </Link>
          <span className="text-bronze">Privacy Policy</span>
        </nav>

        <section className="space-y-3">
          <span className="eyebrow text-bronze block">TRANSPARENT DATA PRACTICES</span>
          <h1 className="display text-4xl sm:text-6xl text-foreground">Privacy &amp; Cookie Notice.</h1>
          <p className="font-sans text-sm sm:text-base text-muted-foreground leading-relaxed">
            This policy explains how {settings.brandName} ({settings.subBrandName}, {settings.addressLine}, {settings.locality}) handles appointment bookings, WhatsApp enquiries, analytics, and cookie consent on {SITE_URL}.
          </p>
        </section>

        <div className="space-y-5">
          <section className="rounded-2xl border border-white/10 bg-[#141417] p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-bronze font-mono text-xs uppercase">
              <ShieldCheck className="h-4 w-4" />
              <h2>Appointment Bookings</h2>
            </div>
            <p className="font-sans text-xs sm:text-sm text-muted-foreground leading-relaxed">
              When you submit an appointment enquiry, we collect only your name, phone number, preferred service, date, time, and optional notes solely to schedule and confirm your visit. We never sell or broker personal information.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#141417] p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-bronze font-mono text-xs uppercase">
              <MessageCircle className="h-4 w-4" />
              <h2>WhatsApp &amp; Phone Links</h2>
            </div>
            <p className="font-sans text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Clicking WhatsApp links connects to {settings.phone} via WhatsApp (`wa.me`), governed by WhatsApp’s privacy policy. Telephone links initiate a direct call from your device dialer.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#141417] p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-bronze font-mono text-xs uppercase">
              <BarChart3 className="h-4 w-4" />
              <h2>Analytics &amp; Consent Mode</h2>
            </div>
            <p className="font-sans text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Optional analytics (Google Tag Manager / Google Analytics 4 / Microsoft Clarity when enabled on production) run strictly under Consent Mode v2 (`analytics_storage` defaults to `denied`). Staging environments are excluded from external analytics and search indexing.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#141417] p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-bronze font-mono text-xs uppercase">
              <EyeOff className="h-4 w-4" />
              <h2>Personal Information Protection</h2>
            </div>
            <p className="font-sans text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Sensitive booking inputs (name, mobile number, and notes) are masked (`data-clarity-mask`) and excluded from analytics payloads.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#141417] p-6 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 text-bronze font-mono text-xs uppercase">
                <SlidersHorizontal className="h-4 w-4" />
                <h2>Cookie Consent &amp; Opt-Out</h2>
              </div>
              <span className="font-mono text-[11px] px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10">
                Status:{' '}
                {gpcActive
                  ? 'Opted Out (GPC Signal)'
                  : analyticsEnabled === true
                  ? 'Analytics Accepted'
                  : 'Essential Only'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleToggleConsent(true)}
                className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                  analyticsEnabled === true && !gpcActive
                    ? 'bg-white text-black'
                    : 'bg-white/10 text-white border border-white/15'
                }`}
              >
                Enable Optional Analytics
              </button>
              <button
                type="button"
                onClick={() => handleToggleConsent(false)}
                className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                  analyticsEnabled === false || gpcActive
                    ? 'bg-bronze text-black'
                    : 'bg-white/5 text-neutral-200 border border-white/15'
                }`}
              >
                Opt Out / Essential Only
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#141417] p-6 space-y-2">
            <h2 className="font-archivo text-sm text-foreground">Contact Regarding Privacy</h2>
            <p className="font-sans text-xs sm:text-sm text-muted-foreground">
              Contact {settings.brandName} at{' '}
              <a
                href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}
                onClick={() => trackEvent('call_click', { source: 'privacy_notice', phone_type: 'mobile' })}
                className="text-bronze underline"
              >
                {settings.phone}
              </a>
              {settings.email ? ` or ${settings.email}` : ''}.
            </p>
          </section>
        </div>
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
