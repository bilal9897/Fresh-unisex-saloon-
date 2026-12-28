'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import {
  configureRuntimeAnalytics,
  loadExternalAnalytics,
  RuntimeAnalyticsConfig,
  trackEvent,
  trackPageView,
} from '@/lib/analytics';

const SCROLL_MILESTONES = [25, 50, 75, 90] as const;
const ENGAGED_TIME_MILESTONES_SEC = [15, 30, 60] as const;

export function AnalyticsBootstrap({ config }: { config?: RuntimeAnalyticsConfig }) {
  const pathname = usePathname() || '/';
  const isAdminRoute = pathname.startsWith('/admin');

  useEffect(() => {
    if (config) configureRuntimeAnalytics(config);
    if (isAdminRoute) return;
    loadExternalAnalytics();
  }, [config, isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute) return;
    const timer = window.setTimeout(() => {
      const search = typeof window !== 'undefined' ? window.location.search : '';
      trackPageView(pathname, search);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [pathname, isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute) return;

    const reachedScroll = new Set<number>();
    const reachedEngaged = new Set<number>();
    let activeSeconds = 0;
    let scrollTickPending = false;

    const checkScrollDepth = () => {
      scrollTickPending = false;
      const docEl = document.documentElement;
      const scrollable = docEl.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const pct = Math.min(100, Math.round((window.scrollY / scrollable) * 100));

      for (const milestone of SCROLL_MILESTONES) {
        if (pct >= milestone && !reachedScroll.has(milestone)) {
          reachedScroll.add(milestone);
          trackEvent('scroll_depth', {
            page_path: pathname,
            percent_scrolled: milestone,
          });
        }
      }
    };

    const onScroll = () => {
      if (scrollTickPending) return;
      scrollTickPending = true;
      window.requestAnimationFrame(checkScrollDepth);
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      activeSeconds += 5;

      for (const sec of ENGAGED_TIME_MILESTONES_SEC) {
        if (activeSeconds >= sec && !reachedEngaged.has(sec)) {
          reachedEngaged.add(sec);
          trackEvent('engaged_time', {
            page_path: pathname,
            seconds_engaged: sec,
          });
        }
      }
    }, 5000);

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearInterval(intervalId);
    };
  }, [pathname, isAdminRoute]);

  return null;
}
