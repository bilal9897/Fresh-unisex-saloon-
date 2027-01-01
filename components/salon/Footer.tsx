'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Phone,
  ArrowRight,
  ArrowUpRight,
  ArrowUp,
  Star,
  User,
  Calendar,
  ChevronDown,
  Navigation,
  Check,
} from 'lucide-react';
import { ServiceCategoryRecord, ServiceRecord, SiteSettings } from '@/lib/types';
import { getSalonOpenStatusIST, IstOpenStatus } from '@/lib/site-config';
import { trackEvent } from '@/lib/analytics';
import { openConsentPreferences } from '@/lib/consent';

interface FooterProps {
  settings: SiteSettings;
  categories?: ServiceCategoryRecord[];
  services?: ServiceRecord[];
  onOpenBooking?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  categories = [],
  services = [],
  onOpenBooking,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [notes, setNotes] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [istStatus, setIstStatus] = useState<IstOpenStatus>({
    isOpen: true,
    label: settings.hoursDisplay,
    detail: settings.hoursDisplay,
  });
  const [minDate, setMinDate] = useState('');
  const [currentYear, setCurrentYear] = useState<number | string>('2026');
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [mapVisible, setMapVisible] = useState(false);

  useEffect(() => {
    setIstStatus(getSalonOpenStatusIST(settings));
    const now = new Date();
    setMinDate(now.toISOString().split('T')[0]);
    setCurrentYear(now.getFullYear());
  }, [settings]);

  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setMapVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setMapVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: '500px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const phoneHref = `tel:${settings.phone.replace(/[^\d+]/g, '')}`;
  const whatsappUrl = `https://wa.me/${settings.whatsappNumber}`;
  const timeSlots =
    settings.bookingTimeSlots.length > 0
      ? settings.bookingTimeSlots
      : ['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '04:00 PM', '06:00 PM', '07:30 PM'];

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmittedMsg('');
    if (!name.trim() || !phone.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceName: serviceName || 'General Grooming Consultation',
          preferredDate: date || new Date(Date.now() + 86400000).toISOString().split('T')[0],
          preferredTime: time || 'Flexible',
          customerName: name.trim(),
          customerPhone: phone.trim(),
          notes: notes.trim(),
          source: 'footer_form',
          website: honeypot,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; id?: string; error?: string };
      if (!res.ok) {
        setErrorMsg(json.error || 'Please check your name and mobile number.');
        setSubmitting(false);
        return;
      }

      trackEvent('generate_lead', {
        source: 'footer_form',
        lead_type: 'footer_whatsapp_booking',
        service_name: serviceName || 'General Consultation',
        currency: 'INR',
      });
      trackEvent('whatsapp_click', {
        source: 'footer_form',
        service_name: serviceName || 'General Consultation',
      });

      const lines = [
        `Hello ${settings.brandName} (${settings.subBrandName}), I would like to book an appointment:`,
        `Name: ${name.trim()}`,
        `Phone: ${phone.trim()}`,
        `Service: ${serviceName || 'General Grooming Consultation'}`,
        `Date: ${date || 'Earliest Available'}`,
        `Time: ${time || 'Flexible'}`,
        notes.trim() ? `Notes: ${notes.trim()}` : null,
        json.id ? `Ref: ${json.id}` : null,
      ].filter(Boolean);

      window.open(`${whatsappUrl}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener,noreferrer');
      setSubmittedMsg(json.id ? `Booking request saved (${json.id}).` : 'Booking request sent.');
    } catch {
      setErrorMsg('Unable to submit booking right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="relative z-10 border-t border-border/40 section-surface-footer text-foreground pt-12 sm:pt-16 pb-28 sm:pb-16 px-4 sm:px-8 md:px-16 overflow-hidden">
      <div className="mx-auto max-w-7xl space-y-12 sm:space-y-16 relative">
        {/* Book Online Form (#book) */}
        <div id="book" className="max-w-xl mx-auto w-full scroll-mt-24">
          <form
            onSubmit={handleQuickSubmit}
            className="relative rounded-2xl border border-white/10 bg-[#141417] ios-hardware-card shadow-2xl p-5 sm:p-7 space-y-4"
          >
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />

            <div>
              <span className="eyebrow text-[10px] text-bronze block">SCHEDULE YOUR VISIT</span>
              <h3 className="font-archivo text-xl sm:text-2xl text-foreground font-bold mt-1">
                Book Online &amp; WhatsApp
              </h3>
              <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
                {settings.hoursDisplay} • {settings.addressLine}
              </p>
            </div>

            <div className="space-y-3 border-t border-b border-white/10 py-3.5">
              <div className="space-y-1">
                <label htmlFor="footer-name-input" className="text-[10px] tracking-[0.2em] font-mono uppercase text-muted-foreground block">
                  YOUR NAME
                </label>
                <div className="flex items-center bg-background/70 border border-white/10 rounded-xl px-3.5 py-2.5">
                  <User className="h-4 w-4 text-bronze shrink-0" />
                  <input
                    id="footer-name-input"
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    data-clarity-mask="true"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    className="bg-transparent text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none w-full ml-2.5"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="footer-phone-input" className="text-[10px] tracking-[0.2em] font-mono uppercase text-muted-foreground block">
                  PHONE NUMBER
                </label>
                <div className="flex items-center bg-background/70 border border-white/10 rounded-xl px-3.5 py-2.5">
                  <Phone className="h-4 w-4 text-bronze shrink-0" />
                  <input
                    id="footer-phone-input"
                    name="phone"
                    type="tel"
                    required
                    minLength={10}
                    data-clarity-mask="true"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="bg-transparent text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none w-full ml-2.5 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="footer-service-select" className="text-[10px] tracking-[0.2em] font-mono uppercase text-muted-foreground block">
                  SELECT SERVICE
                </label>
                <div className="relative flex items-center bg-background/70 border border-white/10 rounded-xl px-3.5 py-2.5">
                  <select
                    id="footer-service-select"
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm text-foreground focus:outline-none appearance-none cursor-pointer pr-6 [&>option]:bg-card [&>option]:text-foreground"
                  >
                    <option value="">Choose a service</option>
                    {services.map((s) => (
                      <option key={s.id} value={`${s.name} (${s.priceDisplay})`}>
                        {s.name} — {s.priceDisplay}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="h-4 w-4 text-muted-foreground pointer-events-none absolute right-3.5" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="footer-date-input" className="text-[10px] tracking-[0.2em] font-mono uppercase text-muted-foreground block">
                    DATE
                  </label>
                  <div className="flex items-center bg-background/70 border border-white/10 rounded-xl px-3 py-2.5">
                    <Calendar className="h-3.5 w-3.5 text-bronze shrink-0" />
                    <input
                      id="footer-date-input"
                      name="preferredDate"
                      type="date"
                      min={minDate || undefined}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="[color-scheme:dark] bg-transparent text-xs text-foreground focus:outline-none w-full ml-2"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="footer-time-select" className="text-[10px] tracking-[0.2em] font-mono uppercase text-muted-foreground block">
                    TIME
                  </label>
                  <div className="relative flex items-center bg-background/70 border border-white/10 rounded-xl px-3 py-2.5">
                    <select
                      id="footer-time-select"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full bg-transparent text-xs text-foreground focus:outline-none appearance-none cursor-pointer pr-4 [&>option]:bg-card [&>option]:text-foreground"
                    >
                      <option value="">Select time</option>
                      {timeSlots.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground pointer-events-none absolute right-2.5" />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="footer-notes-input" className="text-[10px] tracking-[0.2em] font-mono uppercase text-muted-foreground block">
                  MESSAGE (OPTIONAL)
                </label>
                <textarea
                  id="footer-notes-input"
                  name="notes"
                  rows={2}
                  data-clarity-mask="true"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Special preferences..."
                  className="bg-background/70 border border-white/10 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none resize-none w-full"
                />
              </div>
            </div>

            {errorMsg && <p className="text-xs font-mono text-red-400">{errorMsg}</p>}
            {submittedMsg && (
              <p className="text-xs font-mono text-emerald-400 flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5" />
                <span>{submittedMsg}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="ios-btn-dark-pill w-full justify-center !py-3.5 text-xs sm:text-sm font-bold shadow-xl hover:border-bronze disabled:opacity-50"
            >
              <span>{submitting ? 'Submitting...' : 'Confirm on WhatsApp'}</span>
              <ArrowRight className="h-4 w-4 text-bronze" />
            </button>
          </form>
        </div>

        {/* Find Us & Map */}
        <div id="contact" className="space-y-6 pt-4 scroll-mt-24">
          <div className="space-y-2">
            <span className="text-[11px] font-mono tracking-[0.25em] text-bronze uppercase font-semibold block">
              C O N T A C T
            </span>
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-serif text-white tracking-tight">
              Find <span className="italic font-serif font-normal">us</span>
            </h2>
            <p className="text-sm text-neutral-400 max-w-xl">
              Visit our unisex salon in Balmatta / Hampankatta, Mangalore or reach out via WhatsApp &amp; call.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-stretch">
            <div className="rounded-2xl border border-white/10 bg-[#141417] p-5 sm:p-7 flex flex-col justify-between space-y-5 shadow-2xl">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="eyebrow text-[10px] text-bronze">STUDIO LOCATION</span>
                <span className={`text-xs font-mono ${istStatus.isOpen ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {istStatus.label}
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="font-archivo text-xl text-foreground font-bold">{settings.subBrandName}</h3>
                <p className="font-serif text-base text-foreground/90 leading-snug">
                  {settings.addressLine}, {settings.locality}, {settings.region} {settings.postalCode}
                </p>
                <p className="font-mono text-xs text-bronze">{settings.hoursDisplay}</p>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-b border-white/10 py-3.5">
                <div>
                  <span className="text-[10px] font-mono text-muted-foreground uppercase block">Phone</span>
                  <a
                    href={phoneHref}
                    onClick={() => trackEvent('call_click', { source: 'footer_link', phone_type: 'mobile' })}
                    className="font-mono text-base font-bold text-foreground hover:text-bronze"
                  >
                    {settings.phone}
                  </a>
                </div>
                <a
                  href={phoneHref}
                  onClick={() => trackEvent('call_click', { source: 'footer_btn', phone_type: 'mobile' })}
                  className="ios-btn-dark-pill !py-2 !px-4 text-xs font-semibold hover:border-bronze"
                >
                  <Phone className="h-3 w-3 text-bronze" />
                  <span>Call Now</span>
                </a>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackEvent('whatsapp_click', { source: 'footer_pill' })}
                  className="ios-btn-dark-pill !py-2.5 text-xs font-semibold justify-center hover:border-bronze"
                >
                  <span>WhatsApp</span>
                  <ArrowRight className="h-3.5 w-3.5 text-bronze" />
                </a>
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="ios-btn-dark-pill !py-2.5 text-xs font-semibold justify-center hover:border-bronze"
                >
                  <span>{settings.instagramHandle}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-bronze" />
                </a>
              </div>
            </div>

            <div
              ref={mapContainerRef}
              className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#131316] min-h-[280px] flex flex-col justify-between p-4 shadow-2xl"
            >
              {mapVisible && (
                <iframe
                  title={`${settings.subBrandName} Location`}
                  src={settings.mapsEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    border: 0,
                    filter: 'invert(90%) hue-rotate(180deg) brightness(85%) contrast(110%)',
                  }}
                />
              )}
              <a
                href={settings.mapsPlaceUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackEvent('directions_click', { source: 'footer_map_pin' })}
                className="relative z-10 self-start ios-btn-dark-pill !py-1.5 !px-3 text-[11px] font-semibold backdrop-blur-md"
              >
                <MapPin className="h-3 w-3 text-bronze" />
                <span>{settings.landmark}, {settings.locality}</span>
              </a>
              <a
                href={settings.mapsPlaceUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackEvent('directions_click', { source: 'footer_get_directions' })}
                className="relative z-10 self-end ios-btn-dark-pill !py-2 !px-4 text-xs font-semibold backdrop-blur-md hover:border-bronze"
              >
                <Navigation className="h-3.5 w-3.5 text-bronze" />
                <span>Get Directions</span>
              </a>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="pt-8 border-t border-white/10 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 space-y-3">
            <span className="font-serif italic text-2xl font-bold text-foreground block">
              {settings.brandName}
            </span>
            <p className="font-sans text-xs sm:text-sm text-muted-foreground max-w-sm">
              {settings.subBrandName} — {settings.addressLine}, {settings.locality}, {settings.region} {settings.postalCode}.
            </p>
            <a
              href={settings.googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('review_click', { action: 'write', source: 'footer_badge' })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 hover:border-bronze text-[11px] font-mono text-neutral-300"
            >
              <Star className="h-3 w-3 text-bronze" />
              <span>{settings.reviewsSummary.rating} ★ Google Reviews ({settings.reviewsSummary.reviewCountLabel})</span>
            </a>
          </div>

          <div className="md:col-span-7 grid grid-cols-2 gap-6">
            <div className="space-y-3">
              <span className="eyebrow text-bronze block text-[11px]">EXPLORE</span>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li><Link href="/#about" className="hover:text-foreground">About {settings.brandName}</Link></li>
                <li><Link href="/services" className="hover:text-foreground">Services &amp; Pricing</Link></li>
                <li><Link href="/gallery" className="hover:text-foreground">Work Gallery &amp; Reels</Link></li>
                <li><Link href="/contact" className="hover:text-foreground">Contact &amp; Directions</Link></li>
                <li><Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
                {onOpenBooking && (
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        trackEvent('booking_click', { source: 'footer_explore' });
                        onOpenBooking();
                      }}
                      className="text-bronze font-semibold hover:underline cursor-pointer"
                    >
                      Book Appointment →
                    </button>
                  </li>
                )}
              </ul>
            </div>

            <div className="space-y-3">
              <span className="eyebrow text-bronze block text-[11px]">SERVICES</span>
              <ul className="space-y-2 text-xs text-muted-foreground">
                {categories.map((c) => (
                  <li key={c.id}>
                    <Link href={`/services/${c.slug}`} className="hover:text-foreground">
                      {c.title}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/services#packages" className="text-bronze font-semibold hover:underline">
                    Package Deals →
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-[11px] font-mono text-muted-foreground">
          <span>
            © {currentYear} {settings.subBrandName.toUpperCase()} • {settings.locality.toUpperCase()}, {settings.region.toUpperCase()}
          </span>

          <div className="flex items-center gap-5">
            <button type="button" onClick={openConsentPreferences} className="hover:text-foreground cursor-pointer">
              COOKIE SETTINGS
            </button>
            <Link href="/privacy" className="hover:text-foreground">
              PRIVACY POLICY
            </Link>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-1 hover:text-foreground cursor-pointer"
            >
              <span>TOP</span>
              <ArrowUp className="h-3.5 w-3.5 text-bronze" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
