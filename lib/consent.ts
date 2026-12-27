'use client';

export type ConsentStatus = 'granted' | 'denied';

export interface ConsentPreferences {
  analytics: boolean;
  updatedAt: string;
  version: number;
}

export const CONSENT_STORAGE_KEY = 'fresh_salon_consent_v1';
export const CONSENT_VERSION = 1;
export const CONSENT_CHANGE_EVENT = 'fresh:consent-change';
export const OPEN_CONSENT_EVENT = 'fresh:open-consent';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
    __freshGtmLoaded?: boolean;
    __freshConsentInitialized?: boolean;
  }
}

export function hasGlobalPrivacyControl(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

export function ensureGtagFunction(): (...args: unknown[]) => void {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }
  return window.gtag;
}

export function getStoredConsent(): ConsentPreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentPreferences>;
    if (typeof parsed.analytics !== 'boolean') return null;
    return {
      analytics: parsed.analytics,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
      version: typeof parsed.version === 'number' ? parsed.version : CONSENT_VERSION,
    };
  } catch {
    return null;
  }
}

export function isAnalyticsConsented(): boolean {
  if (hasGlobalPrivacyControl()) return false;
  return getStoredConsent()?.analytics === true;
}

function expireCookie(name: string, domain?: string): void {
  const domainPart = domain ? `; domain=${domain}` : '';
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domainPart}; SameSite=Lax`;
}

export function clearAnalyticsCookies(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const targetPrefixes = ['_ga', '_gid', '_gat', '_clck', '_clsk'];
  const host = window.location.hostname;
  const rootDomain = host.startsWith('www.') ? host.slice(4) : host;
  const candidateDomains = [undefined, host, `.${host}`, rootDomain, `.${rootDomain}`];

  const existingCookies = document.cookie
    .split(';')
    .map((c) => c.trim().split('=')[0])
    .filter(Boolean);

  for (const cookieName of existingCookies) {
    if (targetPrefixes.some((prefix) => cookieName === prefix || cookieName.startsWith(`${prefix}_`))) {
      for (const dom of candidateDomains) {
        expireCookie(cookieName, dom);
      }
    }
  }
}

function syncClarityConsent(granted: boolean): void {
  if (typeof window === 'undefined' || typeof window.clarity !== 'function') return;
  try {
    window.clarity('consentv2', {
      ad_Storage: 'denied',
      analytics_Storage: granted ? 'granted' : 'denied',
    });
    window.clarity('consent', granted);
  } catch {
    // Ignore Clarity API errors when script is not loaded
  }
}

export function initConsentDefaults(): void {
  if (typeof window === 'undefined') return;
  if (window.__freshConsentInitialized) return;
  window.__freshConsentInitialized = true;

  const gtag = ensureGtagFunction();
  const granted = isAnalyticsConsented();

  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: granted ? 'granted' : 'denied',
    functionality_storage: 'granted',
    personalization_storage: 'denied',
    security_storage: 'granted',
    wait_for_update: 500,
  });

  window.dataLayer?.push({
    event: 'fresh_consent_default',
    analytics_consent: granted ? 'granted' : 'denied',
  });

  syncClarityConsent(granted);
}

export function applyConsentPreference(analyticsGranted: boolean): ConsentPreferences {
  const prefs: ConsentPreferences = {
    analytics: analyticsGranted,
    updatedAt: new Date().toISOString(),
    version: CONSENT_VERSION,
  };

  if (typeof window === 'undefined') return prefs;

  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage failures
  }

  const gtag = ensureGtagFunction();
  const status: ConsentStatus = analyticsGranted ? 'granted' : 'denied';

  gtag('consent', 'update', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: status,
    functionality_storage: 'granted',
    personalization_storage: 'denied',
    security_storage: 'granted',
  });

  window.dataLayer?.push({
    event: 'fresh_consent_update',
    analytics_consent: status,
  });

  syncClarityConsent(analyticsGranted);

  if (!analyticsGranted) {
    clearAnalyticsCookies();
  }

  window.dispatchEvent(new CustomEvent(CONSENT_CHANGE_EVENT, { detail: prefs }));
  return prefs;
}

export function openConsentPreferences(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_CONSENT_EVENT));
}
