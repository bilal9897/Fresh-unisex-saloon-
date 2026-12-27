'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  X,
  Check,
  Calendar as CalendarIcon,
  User,
  Phone,
  ArrowRight,
  ArrowLeft,
  MessageSquare,
} from 'lucide-react';
import {
  PackageRecord,
  ServiceCategoryRecord,
  ServiceRecord,
  SiteSettings,
} from '@/lib/types';
import { trackEvent } from '@/lib/analytics';

interface BookingModalProps {
  settings: SiteSettings;
  categories: ServiceCategoryRecord[];
  services: ServiceRecord[];
  packages: PackageRecord[];
  isOpen: boolean;
  onClose: () => void;
  initialServiceId?: string | null;
  initialServiceLabel?: string | null;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  settings,
  categories,
  services,
  packages,
  isOpen,
  onClose,
  initialServiceId = null,
  initialServiceLabel = null,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [activeCatId, setActiveCatId] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string>(initialServiceId || services[0]?.id || '');
  const [customLabel, setCustomLabel] = useState<string>(initialServiceLabel || '');
  const [date, setDate] = useState<string>(
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [time, setTime] = useState<string>(settings.bookingTimeSlots[2] || '10:00 AM');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [bookingRefId, setBookingRefId] = useState('');
  const leadSubmittedRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      leadSubmittedRef.current = false;
      setSubmitError('');
      setIsConfirmed(false);
      if (initialServiceId || initialServiceLabel) {
        setSelectedId(initialServiceId || services[0]?.id || '');
        setCustomLabel(initialServiceLabel || '');
        setStep(2);
      } else {
        setCustomLabel('');
        setStep(1);
      }
    }
  }, [isOpen, initialServiceId, initialServiceLabel, services]);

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

  const matchedService = services.find((s) => s.id === selectedId);
  const matchedPackage = packages.find((p) => p.id === selectedId);
  const effectiveName =
    customLabel || matchedService?.name || matchedPackage?.name || 'Salon Consultation';
  const effectivePrice = matchedService
    ? matchedService.priceInr
    : matchedPackage
    ? matchedPackage.priceInr
    : 0;
  const effectivePriceLabel = matchedService
    ? matchedService.priceDisplay
    : matchedPackage
    ? `₹${matchedPackage.priceInr.toLocaleString('en-IN')}`
    : 'Upon Consultation';

  const visibleServices =
    activeCatId === 'all' ? services : services.filter((s) => s.categoryId === activeCatId);

  const timeSlots =
    settings.bookingTimeSlots.length > 0
      ? settings.bookingTimeSlots
      : ['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '04:00 PM', '06:00 PM', '07:30 PM'];

  const buildWhatsAppMessage = () => {
    return `Hello ${settings.brandName} (${settings.subBrandName}), I would like to book an appointment:

*Name:* ${name.trim() || 'Guest'}
*Phone:* ${phone.trim() || 'Provided at salon'}
*Service:* ${effectiveName} (${effectivePriceLabel})
*Date:* ${date}
*Time:* ${time}
${notes.trim() ? `*Notes:* ${notes.trim()}\n` : ''}
Location: ${settings.addressLine}, ${settings.locality} ${settings.postalCode}`;
  };

  async function persistBooking(source: string): Promise<boolean> {
    setSubmitError('');
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: matchedService?.id || matchedPackage?.id || null,
          serviceName: effectiveName,
          preferredDate: date,
          preferredTime: time,
          customerName: name.trim(),
          customerPhone: phone.trim(),
          notes: notes.trim(),
          source,
          website: honeypot,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; id?: string; error?: string };
      if (!res.ok) {
        setSubmitError(json.error || 'Unable to submit booking. Please try again.');
        setIsSubmitting(false);
        return false;
      }
      setBookingRefId(json.id || '');
      if (!leadSubmittedRef.current) {
        leadSubmittedRef.current = true;
        trackEvent('generate_lead', {
          source,
          lead_type: 'appointment_booking',
          service_id: matchedService?.id || matchedPackage?.id || '',
          service_name: effectiveName,
          value: effectivePrice,
          currency: 'INR',
        });
      }
      setIsSubmitting(false);
      return true;
    } catch {
      setSubmitError('Network error submitting booking. You can also book via WhatsApp.');
      setIsSubmitting(false);
      return false;
    }
  }

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await persistBooking('booking_modal_form');
    if (ok) setIsConfirmed(true);
  };

  const handleWhatsAppBooking = async () => {
    trackEvent('whatsapp_click', {
      source: 'booking_modal',
      service_id: matchedService?.id || matchedPackage?.id || '',
      service_name: effectiveName,
    });
    if (name.trim().length >= 2 && phone.replace(/\D/g, '').length >= 10) {
      await persistBooking('booking_modal_whatsapp');
    }
    const waUrl = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(buildWhatsAppMessage())}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setIsConfirmed(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Appointment Reservation"
      className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-6 bg-black/85 backdrop-blur-xl"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xl sm:max-w-2xl rounded-3xl border border-white/15 bg-[#121215]/95 backdrop-blur-2xl shadow-2xl p-5 sm:p-7 md:p-8 font-sans max-h-[92vh] flex flex-col overflow-hidden"
      >
        <button
          onClick={onClose}
          type="button"
          className="absolute top-5 right-5 h-8 w-8 rounded-full bg-white/5 border border-white/10 hover:bg-white/15 flex items-center justify-center text-neutral-400 hover:text-white z-20"
          aria-label="Close booking modal"
        >
          <X className="h-4 w-4" />
        </button>

        {isConfirmed ? (
          <div className="relative z-10 text-center py-8 space-y-6 overflow-y-auto">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-bronze/15 text-bronze border border-bronze/40">
              <Check className="h-8 w-8 stroke-[2.5]" />
            </div>

            <div className="space-y-2">
              <span className="eyebrow text-bronze text-xs">APPOINTMENT RECEIVED</span>
              <h3 className="font-serif text-3xl text-white">You&apos;re on the list.</h3>
              <p className="text-xs sm:text-sm text-neutral-400 max-w-md mx-auto">
                Reservation request saved for{' '}
                <span data-clarity-mask="true" className="text-white font-medium">
                  {name || 'you'}
                </span>{' '}
                at {settings.brandName}, {settings.addressLine}, {settings.locality}.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 max-w-md mx-auto text-left space-y-2.5 font-mono text-xs">
              {bookingRefId && (
                <div className="flex justify-between pb-2 border-b border-white/5">
                  <span className="text-neutral-400">REF ID</span>
                  <span className="text-bronze font-bold">{bookingRefId}</span>
                </div>
              )}
              <div className="flex justify-between pb-2 border-b border-white/5">
                <span className="text-neutral-400">SERVICE</span>
                <span className="text-white font-bold">{effectiveName}</span>
              </div>
              <div className="flex justify-between pb-2 border-b border-white/5">
                <span className="text-neutral-400">SCHEDULE</span>
                <span className="text-bronze font-bold">{date} at {time}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-400">RATE</span>
                <span className="text-white font-bold">{effectivePriceLabel}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href={`https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(buildWhatsAppMessage())}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('whatsapp_click', { source: 'booking_confirmed' })}
                className="w-full sm:w-auto ios-btn-dark-pill !py-3 !px-6 text-xs font-semibold hover:border-bronze"
              >
                <span>Confirm on WhatsApp</span>
                <ArrowRight className="h-3.5 w-3.5 text-bronze" />
              </a>
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-6 py-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-neutral-300"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col h-full overflow-hidden space-y-5">
            <div className="space-y-3 border-b border-white/10 pb-4 shrink-0">
              <span className="eyebrow text-bronze text-[10px]">
                {settings.brandName.toUpperCase()} • {settings.locality.toUpperCase()}
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl text-white">Schedule your visit</h2>

              <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                {[
                  { n: 1, label: 'Service' },
                  { n: 2, label: 'Date & Time' },
                  { n: 3, label: 'Details' },
                ].map((s) => (
                  <button
                    key={s.n}
                    type="button"
                    onClick={() => setStep(s.n as 1 | 2 | 3)}
                    className={`py-1.5 px-2 rounded-lg border text-left transition-all ${
                      step === s.n
                        ? 'border-bronze bg-bronze/10 text-white font-bold'
                        : 'border-white/10 text-neutral-400 hover:text-white'
                    }`}
                  >
                    0{s.n} {s.label}
                  </button>
                ))}
              </div>
            </div>

            {step === 1 && (
              <div className="flex flex-col flex-1 overflow-hidden space-y-3.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveCatId('all')}
                    className={`whitespace-nowrap px-3 py-1 rounded-full text-[11px] font-mono ${
                      activeCatId === 'all'
                        ? 'bg-bronze text-black font-bold'
                        : 'bg-white/5 border border-white/10 text-neutral-400'
                    }`}
                  >
                    All Services
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCatId(cat.id)}
                      className={`whitespace-nowrap px-3 py-1 rounded-full text-[11px] font-mono ${
                        activeCatId === cat.id
                          ? 'bg-bronze text-black font-bold'
                          : 'bg-white/5 border border-white/10 text-neutral-400'
                      }`}
                    >
                      {cat.title}
                    </button>
                  ))}
                  {packages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveCatId('packages')}
                      className={`whitespace-nowrap px-3 py-1 rounded-full text-[11px] font-mono ${
                        activeCatId === 'packages'
                          ? 'bg-bronze text-black font-bold'
                          : 'bg-white/5 border border-white/10 text-neutral-400'
                      }`}
                    >
                      Packages
                    </button>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[42vh]">
                  {activeCatId === 'packages'
                    ? packages.map((pkg) => {
                        const isSel = selectedId === pkg.id;
                        return (
                          <div
                            key={pkg.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => {
                              setSelectedId(pkg.id);
                              setCustomLabel('');
                            }}
                            className={`flex items-center justify-between p-3.5 border rounded-2xl cursor-pointer ${
                              isSel
                                ? 'border-bronze bg-bronze/10'
                                : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                            }`}
                          >
                            <div className="pr-3">
                              <span className="font-archivo text-sm text-white font-bold block">
                                {pkg.name}
                              </span>
                              <span className="text-xs text-neutral-400">{pkg.description}</span>
                            </div>
                            <span className="font-mono text-sm font-bold text-white shrink-0">
                              ₹{pkg.priceInr.toLocaleString('en-IN')}
                            </span>
                          </div>
                        );
                      })
                    : visibleServices.map((svc) => {
                        const isSel = selectedId === svc.id;
                        return (
                          <div
                            key={svc.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => {
                              setSelectedId(svc.id);
                              setCustomLabel('');
                            }}
                            className={`flex items-center justify-between p-3.5 border rounded-2xl cursor-pointer ${
                              isSel
                                ? 'border-bronze bg-bronze/10'
                                : 'border-white/10 bg-white/[0.03] hover:border-white/25'
                            }`}
                          >
                            <div className="pr-3">
                              <span className="font-archivo text-sm text-white font-bold block">
                                {svc.name}
                              </span>
                              <span className="text-xs text-neutral-400">{svc.description}</span>
                            </div>
                            <span className="font-mono text-sm font-bold text-white shrink-0">
                              {svc.priceDisplay}
                            </span>
                          </div>
                        );
                      })}
                </div>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="ios-btn-dark-pill w-full justify-center !py-3 text-xs sm:text-sm font-bold hover:border-bronze"
                >
                  <span>Continue to Date &amp; Time</span>
                  <ArrowRight className="h-4 w-4 text-bronze" />
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="flex flex-col flex-1 overflow-hidden space-y-4">
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs">
                  <span className="font-bold text-white truncate">{effectiveName}</span>
                  <span className="text-bronze font-mono font-bold shrink-0 ml-2">
                    {effectivePriceLabel}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto space-y-4 pr-1 max-h-[44vh]">
                  <div className="space-y-1.5">
                    <label className="text-[10px] tracking-[0.2em] font-mono uppercase text-neutral-400 block">
                      PREFERRED DATE
                    </label>
                    <div className="relative flex items-center bg-[#18181d] border border-white/15 rounded-xl px-3.5 py-3">
                      <CalendarIcon className="h-4 w-4 text-bronze shrink-0" />
                      <input
                        type="date"
                        required
                        value={date}
                        min={new Date().toISOString().split('T')[0]}
                        onChange={(e) => setDate(e.target.value)}
                        className="[color-scheme:dark] bg-transparent text-sm text-white focus:outline-none w-full ml-2.5 font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] tracking-[0.2em] font-mono uppercase text-neutral-400 block">
                      PREFERRED TIME ({settings.hoursDisplay})
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {timeSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setTime(slot)}
                          className={`py-2.5 px-2 rounded-xl font-mono text-xs font-semibold border transition-all ${
                            time === slot
                              ? 'border-bronze bg-bronze text-black font-bold'
                              : 'border-white/10 bg-white/[0.03] text-neutral-300 hover:border-white/25'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="flex-1 py-3 px-4 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-neutral-300 flex items-center justify-center gap-1.5"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="flex-[2] ios-btn-dark-pill !py-3 text-xs sm:text-sm font-bold hover:border-bronze"
                  >
                    <span>Your Details</span>
                    <ArrowRight className="h-4 w-4 text-bronze" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <form onSubmit={handleSubmitForm} className="flex flex-col flex-1 overflow-hidden space-y-3.5">
                {/* Honeypot spam protection field */}
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[44vh]">
                  <div className="space-y-1">
                    <label className="text-[10px] tracking-[0.2em] font-mono uppercase text-neutral-400 block">
                      YOUR NAME
                    </label>
                    <div className="flex items-center bg-[#18181d] border border-white/15 rounded-xl px-3.5 py-3">
                      <User className="h-4 w-4 text-bronze shrink-0" />
                      <input
                        type="text"
                        required
                        minLength={2}
                        data-clarity-mask="true"
                        autoComplete="name"
                        placeholder="Full Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="bg-transparent text-sm text-white placeholder:text-neutral-500 focus:outline-none w-full ml-2.5"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] tracking-[0.2em] font-mono uppercase text-neutral-400 block">
                      MOBILE NUMBER
                    </label>
                    <div className="flex items-center bg-[#18181d] border border-white/15 rounded-xl px-3.5 py-3">
                      <Phone className="h-4 w-4 text-bronze shrink-0" />
                      <input
                        type="tel"
                        required
                        minLength={10}
                        data-clarity-mask="true"
                        autoComplete="tel"
                        placeholder="+91 98765 43210"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="bg-transparent text-sm text-white placeholder:text-neutral-500 focus:outline-none w-full ml-2.5 font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] tracking-[0.2em] font-mono uppercase text-neutral-400 block">
                      NOTES (OPTIONAL)
                    </label>
                    <div className="flex items-start bg-[#18181d] border border-white/15 rounded-xl px-3.5 py-2.5">
                      <MessageSquare className="h-4 w-4 text-bronze shrink-0 mt-0.5" />
                      <textarea
                        rows={2}
                        data-clarity-mask="true"
                        placeholder="Special preferences..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="bg-transparent text-sm text-white placeholder:text-neutral-500 focus:outline-none w-full ml-2.5 resize-none"
                      />
                    </div>
                  </div>

                  {submitError && (
                    <p className="text-xs font-mono text-red-400 bg-red-950/30 border border-red-500/30 rounded-xl px-3 py-2">
                      {submitError}
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-1 shrink-0">
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="flex-1 py-3 px-4 rounded-full bg-white/5 border border-white/10 text-xs font-semibold text-neutral-300 flex items-center justify-center gap-1.5"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Back</span>
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-[2] ios-btn-dark-pill !py-3 text-xs sm:text-sm font-bold hover:border-bronze disabled:opacity-50"
                    >
                      <span>{isSubmitting ? 'Saving...' : 'Confirm Booking'}</span>
                      <ArrowRight className="h-4 w-4 text-bronze" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleWhatsAppBooking}
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 rounded-full bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-2 transition-all"
                  >
                    <span>Book &amp; Confirm on WhatsApp</span>
                  </button>

                  <p className="text-[10px] text-neutral-400 text-center">
                    Only name, phone, and slot are collected for appointment confirmation.{' '}
                    <Link href="/privacy" onClick={onClose} className="text-bronze underline">
                      Privacy Policy
                    </Link>
                  </p>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
