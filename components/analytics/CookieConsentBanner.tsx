'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck, X } from 'lucide-react';
import {
  applyConsentPreference,
  CONSENT_CHANGE_EVENT,
  getStoredConsent,
  hasGlobalPrivacyControl,
  OPEN_CONSENT_EVENT,
} from '@/lib/consent';

export const CookieConsentBanner: React.FC = () => {
  const pathname = usePathname() || '/';
  const [isVisible, setIsVisible] = useState(false);
  const [currentConsent, setCurrentConsent] = useState<boolean | null>(null);

  const isAdminRoute = pathname.startsWith('/admin');

  useEffect(() => {
    if (isAdminRoute) return;
    const stored = getStoredConsent();
    if (stored) {
      setCurrentConsent(stored.analytics);
    } else if (hasGlobalPrivacyControl()) {
      applyConsentPreference(false);
      setCurrentConsent(false);
    } else {
      const timer = window.setTimeout(() => setIsVisible(true), 900);
      return () => window.clearTimeout(timer);
    }
  }, [isAdminRoute]);

  useEffect(() => {
    const handleOpen = () => {
      const stored = getStoredConsent();
      setCurrentConsent(stored ? stored.analytics : null);
      setIsVisible(true);
    };
    const handleConsentChange = (e: Event) => {
      const detail = (e as CustomEvent<{ analytics: boolean }>).detail;
      if (detail && typeof detail.analytics === 'boolean') {
        setCurrentConsent(detail.analytics);
      }
    };

    window.addEventListener(OPEN_CONSENT_EVENT, handleOpen);
    window.addEventListener(CONSENT_CHANGE_EVENT, handleConsentChange);
    return () => {
      window.removeEventListener(OPEN_CONSENT_EVENT, handleOpen);
      window.removeEventListener(CONSENT_CHANGE_EVENT, handleConsentChange);
    };
  }, []);

  if (isAdminRoute || !isVisible) return null;

  const handleChoice = (granted: boolean) => {
    applyConsentPreference(granted);
    setCurrentConsent(granted);
    setIsVisible(false);
  };

  return (
    <aside
      role="dialog"
      aria-label="Cookie and Privacy Consent"
      className="fixed bottom-20 left-3 right-3 sm:bottom-6 sm:left-6 sm:right-auto sm:w-[375px] z-40 rounded-2xl border border-white/15 bg-[#141417]/95 backdrop-blur-2xl p-4 shadow-[0_20px_60px_rgba(0,0,0,0.85)] text-foreground animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-bronze font-mono text-[10px] uppercase tracking-[0.2em]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>Privacy &amp; Analytics</span>
        </div>

        <button
          type="button"
          onClick={() => handleChoice(currentConsent ?? false)}
          className="p-1 rounded-full text-muted-foreground hover:text-white hover:bg-white/10 transition-colors"
          aria-label="Close and keep essential cookies only"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="mt-2 font-sans text-xs text-neutral-300 leading-relaxed">
        Fresh Salon uses optional analytics to understand visits and improve booking usability. Form fields are masked and never sold.{' '}
        <Link href="/privacy" onClick={() => setIsVisible(false)} className="text-bronze underline hover:text-white">
          Privacy Policy
        </Link>
      </p>

      <div className="mt-3.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => handleChoice(true)}
          className="flex-1 py-2 px-3 rounded-full bg-white text-black hover:bg-neutral-200 text-xs font-semibold transition-colors cursor-pointer"
        >
          Accept Analytics
        </button>
        <button
          type="button"
          onClick={() => handleChoice(false)}
          className="flex-1 py-2 px-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-neutral-200 transition-colors cursor-pointer"
        >
          Decline / Opt Out
        </button>
      </div>
    </aside>
  );
};
