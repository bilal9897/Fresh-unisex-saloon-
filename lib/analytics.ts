'use client';

import { ANALYTICS_CONFIG, PRODUCTION_HOSTNAMES } from './site-config';
import { initConsentDefaults, isAnalyticsConsented } from './consent';

export type AnalyticsEventName =
  | 'whatsapp_click'
  | 'call_click'
  | 'booking_click'
  | 'directions_click'
  | 'review_click'
  | 'offer_click'
  | 'generate_lead'
  | 'page_view'
  | 'scroll_depth'
  | 'engaged_time'
  | 'service_view'
  | 'service_category_filter'
  | 'gallery_item_open';

export type AnalyticsParamValue = string | number | boolean | undefined;

export interface RuntimeAnalyticsConfig {
  gtmContainerId?: string;
  gaMeasurementId?: string;
  clarityProjectId?: string;
  siteUrl?: string;
}

let runtimeConfig: RuntimeAnalyticsConfig = {
  gtmContainerId: ANALYTICS_CONFIG.gtmContainerId,
  gaMeasurementId: ANALYTICS_CONFIG.gaMeasurementId,
  clarityProjectId: ANALYTICS_CONFIG.clarityProjectId,
  siteUrl: '',
};

export function configureRuntimeAnalytics(cfg: RuntimeAnalyticsConfig): void {
  runtimeConfig = {
    gtmContainerId: (cfg.gtmContainerId || ANALYTICS_CONFIG.gtmContainerId || '').trim(),
    gaMeasurementId: (cfg.gaMeasurementId || ANALYTICS_CONFIG.gaMeasurementId || '').trim(),
    clarityProjectId: (cfg.clarityProjectId || ANALYTICS_CONFIG.clarityProjectId || '').trim(),
    siteUrl: (cfg.siteUrl || '').trim(),
  };
}
export type AnalyticsParams = Record<string, AnalyticsParamValue>;

const DEV_PREVIEW_SUFFIXES = [
  '.workers.dev',
  '.pages.dev',
  '.trycloudflare.com',
  '.vercel.app',
  '.netlify.app',
];

const PII_BLOCKLIST_KEYS = new Set([
  'name',
  'full_name',
  'customer',
  'customer_name',
  'client',
  'client_name',
  'phone',
  'mobile',
  'tel',
  'telephone',
  'email',
  'mail',
  'address',
  'notes',
  'message',
  'text',
  'comment',
]);

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_PATTERN = /\+?\d[\d\s()-]{6,}\d/;
const GTM_ID_PATTERN = /^GTM-[A-Z0-9]+$/i;
const GA_ID_PATTERN = /^G-[A-Z0-9]+$/i;
const CLARITY_ID_PATTERN = /^[a-z0-9]{6,20}$/i;

const recentEventTimestamps = new Map<string, number>();
let lastTrackedPageKey = '';
let lastTrackedPageUrl = '';

export function isProductionHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().trim();
  const configuredHost = (() => {
    try {
      return runtimeConfig.siteUrl ? new URL(runtimeConfig.siteUrl).hostname.toLowerCase() : '';
    } catch {
      return '';
    }
  })();
  const allowedHosts = configuredHost
    ? [configuredHost, configuredHost.startsWith('www.') ? configuredHost.slice(4) : `www.${configuredHost}`]
    : (PRODUCTION_HOSTNAMES as readonly string[]);
  return allowedHosts.includes(normalized);
}

export function isDevOrPreviewHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase().trim();
  if (!normalized || normalized === 'localhost' || normalized === '127.0.0.1' || normalized === '::1') {
    return true;
  }
  return DEV_PREVIEW_SUFFIXES.some((suffix) => normalized.endsWith(suffix));
}

export function isGtmPreviewDebugSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.has('gtm_debug') || params.get('fresh_gtm_preview') === '1') {
      window.sessionStorage.setItem('fresh_gtm_preview', '1');
      return true;
    }
    return window.sessionStorage.getItem('fresh_gtm_preview') === '1';
  } catch {
    return false;
  }
}

export function isExternalAnalyticsEligible(): boolean {
  if (typeof window === 'undefined') return false;
  const gtmId = runtimeConfig.gtmContainerId || ANALYTICS_CONFIG.gtmContainerId;
  const gaId = runtimeConfig.gaMeasurementId || ANALYTICS_CONFIG.gaMeasurementId;
  const hasGtm = Boolean(gtmId && GTM_ID_PATTERN.test(gtmId));
  const hasGa = Boolean(gaId && GA_ID_PATTERN.test(gaId));
  if (!hasGtm && !hasGa) return false;

  if (isGtmPreviewDebugSession()) return true;
  if (process.env.NODE_ENV !== 'production') return false;
  if (isDevOrPreviewHostname(window.location.hostname)) return false;

  return isProductionHostname(window.location.hostname);
}

export function sanitizeAnalyticsParams(params?: AnalyticsParams): Record<string, string | number | boolean> {
  if (!params) return {};
  const clean: Record<string, string | number | boolean> = {};

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    const lowerKey = key.toLowerCase();
    if (PII_BLOCKLIST_KEYS.has(lowerKey)) continue;

    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) continue;
      if (EMAIL_PATTERN.test(trimmed) || PHONE_PATTERN.test(trimmed)) continue;
      clean[key] = trimmed.slice(0, 120);
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      clean[key] = value;
    }
  }

  return clean;
}

function injectExternalScripts(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__freshGtmLoaded) return;

  initConsentDefaults();

  const gtmId = runtimeConfig.gtmContainerId || ANALYTICS_CONFIG.gtmContainerId;
  const gaId = runtimeConfig.gaMeasurementId || ANALYTICS_CONFIG.gaMeasurementId;
  const clarityId = runtimeConfig.clarityProjectId || ANALYTICS_CONFIG.clarityProjectId;
  window.__freshGtmLoaded = true;
  window.dataLayer = window.dataLayer || [];

  if (gtmId && GTM_ID_PATTERN.test(gtmId)) {
    window.dataLayer.push({
      'gtm.start': Date.now(),
      event: 'gtm.js',
    });
    const script = document.createElement('script');
    script.id = 'fresh-gtm-script';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
    document.head.appendChild(script);
    return;
  }

  if (clarityId && CLARITY_ID_PATTERN.test(clarityId) && !document.getElementById('fresh-clarity-script')) {
    const clarityFn =
      window.clarity ||
      function clarityStub(...args: unknown[]) {
        ((clarityStub as unknown as { q: unknown[][] }).q =
          (clarityStub as unknown as { q: unknown[][] }).q || []).push(args);
      };
    window.clarity = clarityFn;
    const cScript = document.createElement('script');
    cScript.id = 'fresh-clarity-script';
    cScript.async = true;
    cScript.src = `https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}`;
    document.head.appendChild(cScript);
    try {
      window.clarity('consentv2', {
        ad_Storage: 'denied',
        analytics_Storage: isAnalyticsConsented() ? 'granted' : 'denied',
      });
    } catch {
      // Ignore until Clarity script initializes
    }
  }

  if (gaId && GA_ID_PATTERN.test(gaId)) {
    const script = document.createElement('script');
    script.id = 'fresh-ga4-script';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(script);
    window.gtag?.('js', new Date());
    window.gtag?.('config', gaId, { send_page_view: false });
  }
}

export function loadExternalAnalytics(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (!isExternalAnalyticsEligible()) return;
  if (window.__freshGtmLoaded) return;

  initConsentDefaults();

  // In GTM Preview mode, attach immediately; otherwise defer external tag bundle until user intent or 2.6s idle
  if (isGtmPreviewDebugSession()) {
    injectExternalScripts();
    return;
  }

  let triggered = false;
  let timerId = 0;

  const trigger = () => {
    if (triggered) return;
    triggered = true;
    window.clearTimeout(timerId);
    window.removeEventListener('pointerdown', trigger);
    window.removeEventListener('scroll', trigger);
    window.removeEventListener('keydown', trigger);
    window.removeEventListener('touchstart', trigger);
    injectExternalScripts();
  };

  window.addEventListener('pointerdown', trigger, { once: true, passive: true });
  window.addEventListener('scroll', trigger, { once: true, passive: true });
  window.addEventListener('keydown', trigger, { once: true, passive: true });
  window.addEventListener('touchstart', trigger, { once: true, passive: true });
  timerId = window.setTimeout(trigger, 3800);
}

function sendFirstPartyBeacon(eventName: AnalyticsEventName, params: Record<string, string | number | boolean>) {
  if (typeof window === 'undefined') return;
  if (window.location.pathname.startsWith('/admin')) return;
  if (!isAnalyticsConsented()) return;

  const payload = JSON.stringify({
    eventName,
    pagePath: window.location.pathname,
    source: typeof params.source === 'string' ? params.source : '',
    serviceId: typeof params.service_id === 'string' ? params.service_id : '',
    metadata: params,
  });

  try {
    if (typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon('/api/track', blob);
    } else {
      void fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      });
    }
  } catch {
    // Never block UI interactions if analytics beacon fails
  }
}

export function trackEvent(eventName: AnalyticsEventName, params?: AnalyticsParams): void {
  if (typeof window === 'undefined') return;

  const cleanParams = sanitizeAnalyticsParams(params);
  const dedupeKey = `${eventName}:${String(cleanParams.source ?? '')}:${String(cleanParams.service_id ?? '')}`;
  const now = Date.now();
  const lastTime = recentEventTimestamps.get(dedupeKey) ?? 0;
  if (now - lastTime < 400) return;
  recentEventTimestamps.set(dedupeKey, now);

  sendFirstPartyBeacon(eventName, cleanParams);

  if (!isExternalAnalyticsEligible()) return;

  const gaEventName = eventName === 'page_view' ? 'fresh_page_view' : eventName;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: gaEventName,
    ...cleanParams,
    analytics_consent: isAnalyticsConsented() ? 'granted' : 'denied',
    debug_mode: isGtmPreviewDebugSession(),
  });
}

export function trackPageView(pathname: string, search = ''): void {
  if (typeof window === 'undefined') return;
  if (pathname.startsWith('/admin')) return;

  const safeParams = new URLSearchParams();
  if (search) {
    const incoming = new URLSearchParams(search);
    for (const [k, v] of incoming.entries()) {
      const lower = k.toLowerCase();
      if (lower.startsWith('utm_') || lower === 'gclid' || lower === 'fbclid') {
        safeParams.set(k, v);
      }
    }
  }
  const safeSearch = safeParams.toString();
  const dedupeKey = `${pathname}|${safeSearch}`;
  if (lastTrackedPageKey === dedupeKey) return;
  lastTrackedPageKey = dedupeKey;

  const pagePath = safeSearch ? `${pathname}?${safeSearch}` : pathname;
  const pageLocation = `${window.location.origin}${pagePath}`;
  const externalReferrer = document.referrer ? document.referrer.slice(0, 300) : '';
  const pageReferrer = lastTrackedPageUrl || externalReferrer;
  lastTrackedPageUrl = pageLocation;

  trackEvent('page_view', {
    page_path: pagePath,
    page_location: pageLocation,
    page_title: document.title,
    ...(pageReferrer ? { page_referrer: pageReferrer } : {}),
  });
}
