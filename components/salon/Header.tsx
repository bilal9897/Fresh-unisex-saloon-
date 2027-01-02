'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Menu, X, MapPin, ArrowRight, Phone } from 'lucide-react';
import { SiteSettings } from '@/lib/types';
import { trackEvent } from '@/lib/analytics';

interface HeaderProps {
  settings: SiteSettings;
  onOpenBooking: () => void;
  isHidden?: boolean;
  variant?: "default" | "signature";
}

export const Header: React.FC<HeaderProps> = ({ settings, onOpenBooking, isHidden = false, variant = "default" }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const phoneHref = `tel:${settings.phone.replace(/[^\d+]/g, '')}`;
  const logoSrc = settings.logoUrl && settings.logoUrl !== '/images/brand/fresh-logo.webp'
    ? settings.logoUrl
    : '/images/brand/fresh-logo-sm.webp';

  return (
    <>
      {variant === 'signature' ? (
        <header
          className={`signature-header ${isHidden ? 'signature-header--hidden' : ''}`}
          inert={isHidden}
        >
          <div className="signature-header__capsule">
            <Link href="/" className="signature-header__brand" aria-label={`${settings.brandName} home`}>
              <img src={logoSrc} alt={`${settings.brandName} logo`} width={160} height={72} />
            </Link>
            <span className="signature-header__divider" aria-hidden="true" />
            <nav className="signature-header__nav" aria-label="Primary">
              <Link href="/" aria-current="page">Home</Link>
              <Link href="/services">Services</Link>
              <Link href="/gallery">Gallery</Link>
              <Link href="/contact">Contact</Link>
            </nav>
            <a
              href={phoneHref}
              aria-label={`Call ${settings.brandName}`}
              title={`Call ${settings.phone}`}
              className="signature-header__icon"
              onClick={() => trackEvent('call_click', { source: 'header_signature', phone_type: 'mobile' })}
            >
              <Phone aria-hidden="true" />
            </a>
            <button
              type="button"
              className="signature-header__icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="fresh-navigation-menu"
            >
              {mobileMenuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
        </header>
      ) : (
      <header
        className={`fixed top-3 sm:top-4 inset-x-0 z-50 flex justify-center px-3 sm:px-6 pointer-events-none transition-all duration-300 ${
          isHidden ? 'opacity-0 -translate-y-8 pointer-events-none' : 'opacity-100 translate-y-0'
        }`}
      >
        <div
          className={`pointer-events-auto w-full max-w-4xl rounded-full ios-glass-capsule px-3 py-1.5 sm:px-4 sm:py-2 flex items-center justify-between transition-all duration-300 ${
            scrolled ? 'scale-[0.98] shadow-2xl' : 'scale-100'
          }`}
        >
          <Link
            href="/"
            onClick={(e) => {
              if (typeof window !== 'undefined' && window.location.pathname === '/') {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="flex items-center gap-2.5 group"
            aria-label={`${settings.brandName} home`}
          >
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-white/5 border border-white/10 p-1 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:border-bronze/40 transition-all shadow-md overflow-hidden">
              <img
                src={
                  settings.logoUrl && settings.logoUrl !== '/images/brand/fresh-logo.webp'
                    ? settings.logoUrl
                    : '/images/brand/fresh-logo-sm.webp'
                }
                alt={`${settings.brandName} logo`}
                width={36}
                height={36}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-cinzel font-bold text-xs sm:text-sm tracking-[0.2em] text-white uppercase group-hover:text-[#d4d8de] transition-colors leading-tight">
                {settings.brandName}
              </span>
              <span className="hidden sm:inline-block font-mono text-[7.5px] tracking-[0.22em] text-neutral-400 uppercase -mt-0.5">
                {settings.subBrandName} • {settings.locality}
              </span>
            </div>
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-4 lg:gap-6 font-mono text-[11px]">
            <Link href="/#about" className="text-foreground/75 hover:text-foreground link-underline transition-colors tracking-wider">
              ABOUT
            </Link>
            <Link href="/services" className="text-foreground/75 hover:text-foreground link-underline transition-colors tracking-wider">
              SERVICES
            </Link>
            <Link href="/gallery" className="text-foreground/75 hover:text-foreground link-underline transition-colors tracking-wider">
              GALLERY
            </Link>
            <Link href="/contact" className="text-foreground/75 hover:text-foreground link-underline transition-colors tracking-wider">
              CONTACT
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/contact"
              className="ios-glass-btn-circle hidden sm:flex"
              title="Salon Location & Contact"
              aria-label="Contact & Location"
            >
              <MapPin className="h-3.5 w-3.5 text-white/90" />
            </Link>

            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="ios-glass-btn-circle"
              title="Instagram Lookbook"
              aria-label="Instagram"
            >
              <svg className="h-3.5 w-3.5 fill-none stroke-current stroke-2 text-white/90" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="ios-glass-btn-circle"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileMenuOpen ? <X className="h-3.5 w-3.5 text-white" /> : <Menu className="h-3.5 w-3.5 text-white" />}
            </button>
          </div>
        </div>
      </header>
      )}

      {mobileMenuOpen && (
        <div id="fresh-navigation-menu" className="fixed inset-x-4 top-16 sm:top-20 z-50 mx-auto max-w-md !rounded-3xl bg-[#141416]/95 backdrop-blur-2xl border border-white/15 p-5 sm:p-7 space-y-5 animate-in fade-in zoom-in-95 duration-300 shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <img
                src={settings.logoUrl || '/images/brand/fresh-logo.webp'}
                alt={`${settings.brandName} logo`}
                width={24}
                height={24}
                className="h-6 w-6 object-contain"
              />
              <span className="eyebrow text-bronze text-[10px]">{settings.brandName.toUpperCase()} MENU</span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-col space-y-2 font-mono text-xs">
            {variant === 'signature' && (
              <Link href="/" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-center justify-between">
                <span>HOME</span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
              </Link>
            )}
            <Link href="/#about" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-center justify-between">
              <span>ABOUT {settings.brandName.toUpperCase()}</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>
            <Link href="/services" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-center justify-between">
              <span>SERVICES &amp; PRICE LIST</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>
            <Link href="/gallery" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-center justify-between">
              <span>WORK GALLERY &amp; REELS</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>
            <Link href="/contact" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-xl hover:bg-white/10 transition-colors flex items-center justify-between">
              <span>CONTACT &amp; DIRECTIONS</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>
          </div>

          <div className="pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                trackEvent('booking_click', { source: 'header_mobile_menu' });
                onOpenBooking();
              }}
              className="ios-btn-dark-pill w-full justify-center !py-3 text-xs font-bold hover:border-bronze shadow-md group cursor-pointer"
            >
              <span>Book Appointment at {settings.brandName}</span>
              <ArrowRight className="h-3.5 w-3.5 text-bronze transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
