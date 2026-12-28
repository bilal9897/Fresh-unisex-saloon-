'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Briefcase,
  CalendarCheck,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  LogOut,
  MessageCircle,
  PhoneCall,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  Tag,
  TrendingUp,
} from 'lucide-react';
import {
  AdminSession,
  AdminUserRecord,
  AuditLogRecord,
  BeforeAfterRecord,
  BookingRecord,
  GalleryRecord,
  GbpConnectionRecord,
  GbpSyncLogRecord,
  OfferRecord,
  PackageRecord,
  RedirectRecord,
  SeoPageRecord,
  ServiceCategoryRecord,
  ServiceRecord,
  SiteSettings,
} from '@/lib/types';
import { ServicesManager } from './ServicesManager';
import { GalleryManager } from './GalleryManager';
import { OffersManager } from './OffersManager';
import { BookingsManager } from './BookingsManager';
import { GbpManager } from './GbpManager';
import { SettingsSeoManager } from './SettingsSeoManager';
import { SecurityAdminManager } from './SecurityAdminManager';

interface AdminDashboardClientProps {
  initialUser: AdminSession;
  oauthConfigured: boolean;
  initialTab: string;
  justConnected: boolean;
}

interface OverviewPayload {
  overview: {
    visitors: number;
    whatsappClicks: number;
    callClicks: number;
    directionsClicks: number;
    offerClicks: number;
    totalBookings: number;
    pendingBookings: number;
    totalServices: number;
    activeOffers: number;
    r2Configured?: boolean;
    recentActivity: AuditLogRecord[];
    gbpConnection: GbpConnectionRecord | null;
  };
  cms: {
    settings: SiteSettings;
    categories: ServiceCategoryRecord[];
    services: ServiceRecord[];
    packages: PackageRecord[];
    offers: OfferRecord[];
    galleryItems: GalleryRecord[];
    beforeAfterPairs: BeforeAfterRecord[];
    seoPages: SeoPageRecord[];
  };
  bookings: BookingRecord[];
  users: AdminUserRecord[];
  redirects: RedirectRecord[];
  gbpLogs: GbpSyncLogRecord[];
  integrations: {
    ga4: {
      connected: boolean;
      reason?: string;
      totals?: { activeUsers: number; sessions: number; pageViews: number; keyEvents: number };
      topPages?: { path: string; views: number; users: number }[];
      events?: { name: string; count: number }[];
    };
    gsc: {
      connected: boolean;
      reason?: string;
      totals?: { clicks: number; impressions: number; ctr: number; position: number };
      topPages?: { page: string; clicks: number; impressions: number; ctr: number; position: number }[];
      topQueries?: { query: string; clicks: number; impressions: number; ctr: number; position: number }[];
    };
    gbp: {
      connected: boolean;
      apiApprovalRequired?: boolean;
      connectionStatus: string;
      syncMode: string;
      reason?: string;
      reviews?: unknown[];
      posts?: unknown[];
    };
  };
}

type TabKey =
  | 'overview'
  | 'services'
  | 'gallery'
  | 'offers'
  | 'bookings'
  | 'gbp'
  | 'settings'
  | 'security';

const TABS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'overview', label: 'Overview', icon: BarChart3 },
  { key: 'services', label: 'Services', icon: Briefcase },
  { key: 'gallery', label: 'Gallery', icon: ImageIcon },
  { key: 'offers', label: 'Offers', icon: Tag },
  { key: 'bookings', label: 'Bookings', icon: CalendarCheck },
  { key: 'gbp', label: 'Google Business', icon: Globe },
  { key: 'settings', label: 'Settings & SEO', icon: Settings },
  { key: 'security', label: 'Security & Backups', icon: ShieldCheck },
];

export const AdminDashboardClient: React.FC<AdminDashboardClientProps> = ({
  initialUser,
  oauthConfigured,
  initialTab,
  justConnected,
}) => {
  const validTab = TABS.some((t) => t.key === initialTab) ? (initialTab as TabKey) : 'overview';
  const [activeTab, setActiveTab] = useState<TabKey>(validTab);
  const [days, setDays] = useState<7 | 28 | 90>(28);
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/overview?days=${days}`, { cache: 'no-store' });
      if (res.status === 401) {
        window.location.href = '/admin?auth_error=Session+expired';
        return;
      }
      const json = (await res.json()) as OverviewPayload & { error?: string };
      if (!res.ok) throw new Error(json.error || 'Failed to load admin overview');
      setData(json);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: { 'X-CSRF-Token': initialUser.csrfToken },
    });
    window.location.href = '/admin';
  };

  return (
    <div className="min-h-screen bg-[#080707] text-[#F5F5F7]">
      {/* Top Admin Chrome */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0d0c0f]/90 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tracking-tight text-white">
                  Fresh Salon CMS
                </span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wider text-neutral-300">
                  {initialUser.role}
                </span>
              </div>
              <p className="text-[11px] text-neutral-400">
                {initialUser.email} · Session expires{' '}
                {new Date(initialUser.expiresAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {oauthConfigured && (
              <a
                href="/api/auth/google/start?mode=integrations"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs text-neutral-200 hover:bg-white/10"
              >
                <Globe className="w-3.5 h-3.5" />
                Authorize Google APIs
              </a>
            )}
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs text-neutral-200 hover:bg-white/10"
            >
              View Website <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs text-neutral-200 hover:bg-white/10"
              title="Refresh data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-400/25 bg-red-500/10 px-3.5 py-1.5 text-xs text-red-200 hover:bg-red-500/20"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>

        {/* Navigation Pills */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 pb-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {TABS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-white text-black shadow-sm'
                    : 'bg-white/5 text-neutral-400 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
        {justConnected && (
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
            Google account OAuth authorization succeeded. Live GA4, Search Console, and Google Business Profile status refreshed below.
          </div>
        )}

        {errorMsg && (
          <div className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {errorMsg}
          </div>
        )}

        {!data && loading && (
          <div className="rounded-3xl border border-white/10 bg-[#121114] p-10 text-center text-sm text-neutral-400">
            Loading Fresh Salon CMS workspace...
          </div>
        )}

        {data && activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-white">
                  Fresh Salon Performance &amp; Operations
                </h1>
                <p className="text-xs text-neutral-400 mt-1">
                  First-party event telemetry paired with live Google Analytics 4, Search Console, and GBP APIs when authorized.
                </p>
              </div>
              <div className="inline-flex rounded-full border border-white/15 bg-[#121114] p-1 text-xs">
                {([7, 28, 90] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDays(d)}
                    className={`rounded-full px-3.5 py-1 transition ${
                      days === d ? 'bg-white text-black font-semibold' : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {d}d
                  </button>
                ))}
              </div>
            </div>

            {/* Primary KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="rounded-3xl border border-white/10 bg-[#121114] p-5">
                <p className="text-[11px] uppercase tracking-wider text-neutral-400">Visitors (30d)</p>
                <p className="mt-2 text-2xl font-semibold text-white">{data.overview.visitors}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-[#121114] p-5">
                <p className="text-[11px] uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                  <MessageCircle className="w-3 h-3" /> WhatsApp
                </p>
                <p className="mt-2 text-2xl font-semibold text-white">{data.overview.whatsappClicks}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-[#121114] p-5">
                <p className="text-[11px] uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                  <PhoneCall className="w-3 h-3" /> Call Clicks
                </p>
                <p className="mt-2 text-2xl font-semibold text-white">{data.overview.callClicks}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-[#121114] p-5">
                <p className="text-[11px] uppercase tracking-wider text-neutral-400">Bookings</p>
                <p className="mt-2 text-2xl font-semibold text-white">
                  {data.overview.totalBookings}
                  <span className="ml-1.5 text-xs font-normal text-amber-300">
                    ({data.overview.pendingBookings} pending)
                  </span>
                </p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-[#121114] p-5">
                <p className="text-[11px] uppercase tracking-wider text-neutral-400">Active Offers</p>
                <p className="mt-2 text-2xl font-semibold text-white">{data.overview.activeOffers}</p>
              </div>
              <div className="rounded-3xl border border-white/10 bg-[#121114] p-5">
                <p className="text-[11px] uppercase tracking-wider text-neutral-400">Total Services</p>
                <p className="mt-2 text-2xl font-semibold text-white">{data.overview.totalServices}</p>
              </div>
            </div>

            {/* Real External Integrations Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* GA4 Data API */}
              <div className="rounded-3xl border border-white/10 bg-[#121114] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-medium text-white flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-sky-300" /> Google Analytics 4 ({days} days)
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] ${
                      data.integrations.ga4.connected
                        ? 'bg-emerald-500/15 text-emerald-200'
                        : 'bg-white/10 text-neutral-400'
                    }`}
                  >
                    {data.integrations.ga4.connected ? 'Live API' : 'Not Connected'}
                  </span>
                </div>
                {data.integrations.ga4.connected && data.integrations.ga4.totals ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                      <div className="rounded-2xl bg-black/40 p-3">
                        <p className="text-[11px] text-neutral-400">Users</p>
                        <p className="text-lg font-semibold text-white">
                          {data.integrations.ga4.totals.activeUsers}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-black/40 p-3">
                        <p className="text-[11px] text-neutral-400">Sessions</p>
                        <p className="text-lg font-semibold text-white">
                          {data.integrations.ga4.totals.sessions}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-black/40 p-3">
                        <p className="text-[11px] text-neutral-400">Page Views</p>
                        <p className="text-lg font-semibold text-white">
                          {data.integrations.ga4.totals.pageViews}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-black/40 p-3">
                        <p className="text-[11px] text-neutral-400">Key Events</p>
                        <p className="text-lg font-semibold text-white">
                          {data.integrations.ga4.totals.keyEvents}
                        </p>
                      </div>
                    </div>
                    {(data.integrations.ga4.topPages ?? []).length > 0 && (
                      <div className="space-y-1.5 text-xs">
                        <p className="text-neutral-400 uppercase tracking-wider text-[10px]">Top Pages</p>
                        {data.integrations.ga4.topPages!.slice(0, 5).map((p) => (
                          <div key={p.path} className="flex justify-between text-neutral-300 border-b border-white/5 pb-1">
                            <span>{p.path}</span>
                            <span>{p.views} views</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    {data.integrations.ga4.reason || 'Configure GA4_PROPERTY_ID and connect Google OAuth to load verified GA4 reports.'}
                  </p>
                )}
              </div>

              {/* Search Console */}
              <div className="rounded-3xl border border-white/10 bg-[#121114] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-medium text-white flex items-center gap-2">
                    <Globe className="w-4 h-4 text-emerald-300" /> Google Search Console ({days} days)
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] ${
                      data.integrations.gsc.connected
                        ? 'bg-emerald-500/15 text-emerald-200'
                        : 'bg-white/10 text-neutral-400'
                    }`}
                  >
                    {data.integrations.gsc.connected ? 'Live API' : 'Not Connected'}
                  </span>
                </div>
                {data.integrations.gsc.connected && data.integrations.gsc.totals ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                      <div className="rounded-2xl bg-black/40 p-3">
                        <p className="text-[11px] text-neutral-400">Clicks</p>
                        <p className="text-lg font-semibold text-white">
                          {data.integrations.gsc.totals.clicks}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-black/40 p-3">
                        <p className="text-[11px] text-neutral-400">Impressions</p>
                        <p className="text-lg font-semibold text-white">
                          {data.integrations.gsc.totals.impressions}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-black/40 p-3">
                        <p className="text-[11px] text-neutral-400">CTR</p>
                        <p className="text-lg font-semibold text-white">
                          {(data.integrations.gsc.totals.ctr * 100).toFixed(1)}%
                        </p>
                      </div>
                      <div className="rounded-2xl bg-black/40 p-3">
                        <p className="text-[11px] text-neutral-400">Avg Position</p>
                        <p className="text-lg font-semibold text-white">
                          {data.integrations.gsc.totals.position.toFixed(1)}
                        </p>
                      </div>
                    </div>
                    {(data.integrations.gsc.topQueries ?? []).length > 0 && (
                      <div className="space-y-1.5 text-xs">
                        <p className="text-neutral-400 uppercase tracking-wider text-[10px]">Top Queries</p>
                        {data.integrations.gsc.topQueries!.slice(0, 5).map((q) => (
                          <div key={q.query} className="flex justify-between text-neutral-300 border-b border-white/5 pb-1">
                            <span>{q.query}</span>
                            <span>{q.clicks} clicks · {q.impressions} impr.</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    {data.integrations.gsc.reason || 'Configure GSC_SITE_URL and authorize Search Console read access.'}
                  </p>
                )}
              </div>
            </div>

            {/* GBP Status & Recent Audit Feed */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-3xl border border-white/10 bg-[#121114] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-medium text-white">Google Business Profile Status</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('gbp')}
                    className="text-xs text-neutral-300 underline hover:text-white"
                  >
                    Open GBP Controls
                  </button>
                </div>
                <p className="text-xs text-neutral-400">
                  Connection: <strong className="text-white">{data.integrations.gbp.connectionStatus}</strong> · Sync mode:{' '}
                  <strong className="text-white">{data.integrations.gbp.syncMode}</strong>
                </p>
                {!data.integrations.gbp.connected && data.integrations.gbp.reason && (
                  <p className="text-xs text-amber-200/90 bg-amber-500/10 border border-amber-400/20 rounded-xl p-3">
                    {data.integrations.gbp.reason}
                  </p>
                )}
              </div>

              <div className="rounded-3xl border border-white/10 bg-[#121114] p-6 space-y-3">
                <h2 className="text-base font-medium text-white">Recent Administrative Activity</h2>
                {data.overview.recentActivity.length === 0 ? (
                  <p className="text-xs text-neutral-500">No admin changes recorded yet.</p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {data.overview.recentActivity.map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-black/40 border border-white/5 px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="text-white font-medium">{log.action}</span>{' '}
                          <span className="text-neutral-400">({log.entityType})</span>
                          <p className="text-[11px] text-neutral-500">{log.actorEmail}</p>
                        </div>
                        <span className="text-[11px] text-neutral-500 shrink-0">
                          {new Date(log.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {data && activeTab === 'services' && (
          <ServicesManager
            csrfToken={initialUser.csrfToken}
            categories={data.cms.categories}
            services={data.cms.services}
            packages={data.cms.packages}
            r2Configured={Boolean(data.overview.r2Configured)}
            onRefresh={loadDashboard}
          />
        )}

        {data && activeTab === 'gallery' && (
          <GalleryManager
            csrfToken={initialUser.csrfToken}
            galleryItems={data.cms.galleryItems}
            beforeAfterPairs={data.cms.beforeAfterPairs}
            r2Configured={Boolean(data.overview.r2Configured)}
            onRefresh={loadDashboard}
          />
        )}

        {data && activeTab === 'offers' && (
          <OffersManager
            csrfToken={initialUser.csrfToken}
            offers={data.cms.offers}
            onRefresh={loadDashboard}
          />
        )}

        {data && activeTab === 'bookings' && (
          <BookingsManager
            csrfToken={initialUser.csrfToken}
            bookings={data.bookings}
            whatsappNumber={data.cms.settings.whatsappNumber}
            onRefresh={loadDashboard}
          />
        )}

        {data && activeTab === 'gbp' && (
          <GbpManager
            csrfToken={initialUser.csrfToken}
            oauthConfigured={oauthConfigured}
            gbpStatus={data.integrations.gbp}
            logs={data.gbpLogs}
            settings={data.cms.settings}
            onRefresh={loadDashboard}
          />
        )}

        {data && activeTab === 'settings' && (
          <SettingsSeoManager
            csrfToken={initialUser.csrfToken}
            settings={data.cms.settings}
            seoPages={data.cms.seoPages}
            redirects={data.redirects}
            onRefresh={loadDashboard}
          />
        )}

        {data && activeTab === 'security' && (
          <SecurityAdminManager
            csrfToken={initialUser.csrfToken}
            currentUser={initialUser}
            users={data.users}
            onRefresh={loadDashboard}
          />
        )}
      </main>
    </div>
  );
};
