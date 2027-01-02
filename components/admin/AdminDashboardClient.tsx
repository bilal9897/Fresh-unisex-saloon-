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
  Home,
  Menu,
  X,
  ChevronRight,
  Scissors,
  Package,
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
import { PackageManager } from './PackageManager';
import { ActivityChart } from './ActivityChart';
import type { ActivityDay } from '@/lib/admin-analytics';
import type { AdminPermission } from '@/lib/types';

interface AdminDashboardClientProps {
  initialUser: AdminSession;
  oauthConfigured: boolean;
  initialTab: string;
  justConnected: boolean;
}

interface OverviewPayload {
  overview: {
    visitors: number;
    activity: ActivityDay[];
    periodDays: number;
    periodBookings: number;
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

type TabKey = 'overview' | 'bookings' | 'services' | 'packages' | 'gallery' | 'offers' | 'analytics' | 'gbp' | 'settings' | 'security';
const TABS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }>; permissions?: AdminPermission[] }[] = [
  { key: 'overview', label: 'Home', icon: Home },
  { key: 'bookings', label: 'Bookings', icon: CalendarCheck, permissions: ['manage_bookings'] },
  { key: 'services', label: 'Services', icon: Scissors, permissions: ['manage_services'] },
  { key: 'packages', label: 'Packages', icon: Package, permissions: ['manage_services'] },
  { key: 'gallery', label: 'Gallery', icon: ImageIcon, permissions: ['manage_gallery'] },
  { key: 'offers', label: 'Offers', icon: Tag, permissions: ['manage_offers'] },
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
  { key: 'gbp', label: 'Google Business', icon: Globe, permissions: ['manage_gbp'] },
  { key: 'settings', label: 'Website settings', icon: Settings, permissions: ['manage_settings','manage_seo'] },
  { key: 'security', label: 'Security & backups', icon: ShieldCheck, permissions: ['manage_users','manage_backups'] },
];

export const AdminDashboardClient: React.FC<AdminDashboardClientProps> = ({
  initialUser,
  oauthConfigured,
  initialTab,
  justConnected,
}) => {
  const tabs = TABS.filter(t => initialUser.role === 'admin' || !t.permissions || t.permissions.some(p => initialUser.permissions.includes(p)));
  const validTab = tabs.some((t) => t.key === initialTab) ? (initialTab as TabKey) : 'overview';
  const [activeTab, setActiveTab] = useState<TabKey>(validTab);
  const [moreOpen, setMoreOpen] = useState(false);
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

  const primaryTabs = tabs.filter(t => ['overview','bookings','services','gallery'].includes(t.key));
  const secondaryTabs = tabs.filter(t => !primaryTabs.some(p => p.key === t.key));
  const activeLabel = tabs.find(t => t.key === activeTab)?.label || 'Home';
  const navigate = (tab: TabKey) => {
    if (!tabs.some(t => t.key === tab)) return;
    setActiveTab(tab);
    setMoreOpen(false);
    window.scrollTo({top: 0, behavior: 'auto'});
  };
  const canOpen = (tab: TabKey) => tabs.some(t => t.key === tab);
  const number = (n: number) => n.toLocaleString('en-IN');

  const periodControl = (
    <div className="inline-flex gap-1 bg-[#17171a] border border-white/10 rounded-xl p-1 shrink-0" aria-label="Analytics period">
      {([7,28,90] as const).map(d => <button key={d} type="button" disabled={loading} aria-pressed={days === d} onClick={() => setDays(d)} className={`min-h-9 px-2.5 text-xs rounded-lg disabled:opacity-60 ${days === d ? 'bg-white text-black font-semibold' : 'text-neutral-400'}`}>{d}d</button>)}
    </div>
  );

  return (
    <div className="salon-admin min-h-screen bg-[#0b0b0d] text-[#F5F5F7]">
      <header className="sticky top-0 z-40 bg-[#111113]/95 border-b border-white/10 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl flex items-center justify-between px-3.5 sm:px-6 h-16 gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/images/brand/fresh-logo-sm.webp" alt="Fresh Salon" className="w-16 h-9 object-contain shrink-0" />
            <div className="border-l border-white/10 pl-2.5 min-w-0">
              <p className="text-sm font-semibold leading-tight truncate">Salon Admin</p>
              <p className="text-[11px] text-neutral-400 capitalize">{initialUser.role} · {activeLabel}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button type="button" onClick={() => void loadDashboard()} disabled={loading} aria-label="Refresh data" className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 grid place-items-center"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}/></button>
            <Link href="/" target="_blank" rel="noopener noreferrer" aria-label="Open website" className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 grid place-items-center"><ExternalLink className="w-4 h-4"/></Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl lg:grid lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-6 lg:px-6">
        <aside className="hidden lg:flex flex-col sticky top-20 self-start py-4 gap-1.5">
          {tabs.map(({key,label,icon:Icon}) => <button type="button" key={key} aria-current={activeTab===key?'page':undefined} onClick={() => navigate(key)} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-left ${activeTab===key?'bg-white text-black font-semibold':'text-neutral-300 hover:bg-white/5'}`}><Icon className="w-4 h-4"/>{label}</button>)}
          <div className="border-t border-white/10 mt-3 pt-3"><p className="px-3 text-xs text-neutral-400 break-all">{initialUser.email}</p><button type="button" onClick={handleLogout} className="mt-2 px-3 py-3 flex items-center gap-2 text-sm text-red-300"><LogOut className="w-4 h-4"/> Sign out</button></div>
        </aside>
        <main className="min-w-0 px-3.5 sm:px-5 lg:px-0 py-4 pb-28 lg:pb-8 space-y-4">
          {justConnected && <p className="p-3 text-sm rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-200">Google authorization successful.</p>}
          {errorMsg && <p role="alert" className="p-3 text-sm rounded-xl bg-red-500/10 border border-red-500/20 text-red-200">{errorMsg}</p>}
          {!data && loading && <div className="space-y-3 animate-pulse" aria-label="Loading dashboard"><div className="h-16 bg-white/5 rounded-2xl"/><div className="grid grid-cols-2 gap-2"><div className="h-24 bg-white/5 rounded-2xl"/><div className="h-24 bg-white/5 rounded-2xl"/></div><div className="h-64 bg-white/5 rounded-2xl"/></div>}
          {data && activeTab === 'overview' && <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div><h1 className="text-xl sm:text-2xl tracking-tight font-semibold">Overview</h1><p className="text-xs text-neutral-400 mt-1">Last {data.overview.periodDays || days} days</p></div>{periodControl}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                {label:'Page views',value:data.overview.visitors,icon:BarChart3,color:'text-sky-200'},
                {label:'WhatsApp clicks',value:data.overview.whatsappClicks,icon:MessageCircle,color:'text-emerald-200'},
                {label:'Call clicks',value:data.overview.callClicks,icon:PhoneCall,color:'text-blue-200'},
                {label:'New bookings',value:data.overview.periodBookings ?? 0,icon:CalendarCheck,color:'text-amber-200'},
              ].map(({label,value,icon:Icon,color}) => <div key={label} className="rounded-2xl bg-[#151518] border border-white/10 p-3.5 min-w-0"><div className="flex items-center gap-1.5 text-xs text-neutral-400"><Icon className={`w-3.5 h-3.5 shrink-0 ${color}`}/><span>{label}</span></div><p className="text-[25px] leading-tight font-semibold tabular-nums mt-2 text-white">{number(value)}</p></div>)}
            </div>
            {canOpen('bookings') && <button type="button" onClick={() => navigate('bookings')} className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-[#151518] p-3 text-left">
              <div className="shrink-0 rounded-xl bg-amber-500/10 p-2.5"><CalendarCheck className="w-5 h-5 text-amber-200"/></div>
              <div className="flex-1 min-w-0"><p className="font-medium text-sm">{data.overview.pendingBookings} pending booking{data.overview.pendingBookings===1?'':'s'}</p><p className="text-xs text-neutral-400">Manage appointments</p></div><ChevronRight className="w-4 h-4 text-neutral-500 shrink-0"/>
            </button>}
            <div className="grid lg:grid-cols-2 gap-3 items-start">
              <ActivityChart key={data.overview.periodDays} activity={data.overview.activity || []}/>
              <section className="space-y-2.5">
                <h2 className="text-sm font-semibold px-1">Quick actions</h2>
                <div className="grid grid-cols-2 gap-2.5">
                  {([{key:'services', label:'Services',detail:`${data.cms.services.length} services`,icon:Scissors},{key:'packages', label:'Packages',detail:`${data.cms.packages.length} packages`,icon:Package},{key:'gallery', label:'Gallery',detail:`${data.cms.galleryItems.length} items`,icon:ImageIcon},{key:'offers', label:'Offers',detail:`${data.overview.activeOffers} active`,icon:Tag}] as const).filter(t=>canOpen(t.key)).map(({key,label,detail,icon:Icon}) => <button key={key} type="button" onClick={() => navigate(key)} className="rounded-2xl border border-white/10 bg-[#151518] p-3 flex text-left items-center gap-2.5 min-w-0"><div className="rounded-xl bg-white/5 p-2 shrink-0"><Icon className="w-4 h-4 text-neutral-200"/></div><div className="min-w-0"><p className="font-semibold text-sm truncate">{label}</p><p className="text-[11px] text-neutral-400">{detail}</p></div></button>)}
                </div>
                <button type="button" onClick={() => navigate('analytics')} className="w-full rounded-2xl bg-[#151518] border border-white/10 p-3 text-left flex items-center gap-3"><BarChart3 className="h-5 w-5 text-neutral-300"/><span className="flex-1 text-sm font-medium">Google analytics &amp; search performance</span><ChevronRight className="w-4 h-4 text-neutral-500"/></button>
              </section>
            </div>
          </div>}

          {data && activeTab === 'analytics' && <div className="space-y-4">
            <div className="flex justify-between items-center gap-2"><div><h1 className="text-xl font-semibold">Analytics</h1><p className="text-xs text-neutral-400 mt-1">Last {data.overview.periodDays || days} days</p></div>{periodControl}</div>
            <ActivityChart key={data.overview.periodDays} activity={data.overview.activity || []}/>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[['Directions clicks',data.overview.directionsClicks],['Offer clicks',data.overview.offerClicks],['All bookings',data.overview.totalBookings],['Published services',data.overview.totalServices]].map(([label,value]) => <div key={label} className="rounded-xl bg-[#151518] border border-white/10 p-3"><p className="text-xs text-neutral-400">{label}</p><p className="mt-1.5 text-xl font-semibold tabular-nums">{number(Number(value))}</p></div>)}
            </div>
            {oauthConfigured && <a href="/api/auth/google/start?mode=integrations" className="inline-flex items-center gap-2 rounded-xl bg-white/5 border border-white/10 px-3 py-3 text-sm"><Globe className="w-4 h-4"/> Connect / refresh Google data</a>}
            {/* Real External Integrations Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {/* GA4 Data API */}
              <div className="rounded-[22px] border border-white/10 bg-[#151518] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-white flex items-center gap-2">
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
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                      <div className="rounded-xl bg-black/25 p-2.5">
                        <p className="text-[11px] text-neutral-400">Users</p>
                        <p className="text-lg font-semibold text-white">
                          {data.integrations.ga4.totals.activeUsers}
                        </p>
                      </div>
                      <div className="rounded-xl bg-black/25 p-2.5">
                        <p className="text-[11px] text-neutral-400">Sessions</p>
                        <p className="text-lg font-semibold text-white">
                          {data.integrations.ga4.totals.sessions}
                        </p>
                      </div>
                      <div className="rounded-xl bg-black/25 p-2.5">
                        <p className="text-[11px] text-neutral-400">Page Views</p>
                        <p className="text-lg font-semibold text-white">
                          {data.integrations.ga4.totals.pageViews}
                        </p>
                      </div>
                      <div className="rounded-xl bg-black/25 p-2.5">
                        <p className="text-[11px] text-neutral-400">Key Events</p>
                        <p className="text-lg font-semibold text-white">
                          {data.integrations.ga4.totals.keyEvents}
                        </p>
                      </div>
                    </div>
                    {(data.integrations.ga4.topPages ?? []).length > 0 && (
                      <details className="space-y-2 text-xs"><summary className="cursor-pointer text-neutral-300 py-2">Top pages</summary>
                        {data.integrations.ga4.topPages!.slice(0, 5).map((p) => (
                          <div key={p.path} className="flex gap-2 justify-between text-neutral-300 break-all border-b border-white/5 pb-1">
                            <span>{p.path}</span>
                            <span>{p.views} views</span>
                          </div>
                        ))}
                      </details>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    {data.integrations.ga4.reason || 'Configure GA4_PROPERTY_ID and connect Google OAuth to load verified GA4 reports.'}
                  </p>
                )}
              </div>

              {/* Search Console */}
              <div className="rounded-[22px] border border-white/10 bg-[#151518] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-white flex items-center gap-2">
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
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                      <div className="rounded-xl bg-black/25 p-2.5">
                        <p className="text-[11px] text-neutral-400">Clicks</p>
                        <p className="text-lg font-semibold text-white">
                          {data.integrations.gsc.totals.clicks}
                        </p>
                      </div>
                      <div className="rounded-xl bg-black/25 p-2.5">
                        <p className="text-[11px] text-neutral-400">Impressions</p>
                        <p className="text-lg font-semibold text-white">
                          {data.integrations.gsc.totals.impressions}
                        </p>
                      </div>
                      <div className="rounded-xl bg-black/25 p-2.5">
                        <p className="text-[11px] text-neutral-400">CTR</p>
                        <p className="text-lg font-semibold text-white">
                          {(data.integrations.gsc.totals.ctr * 100).toFixed(1)}%
                        </p>
                      </div>
                      <div className="rounded-xl bg-black/25 p-2.5">
                        <p className="text-[11px] text-neutral-400">Avg Position</p>
                        <p className="text-lg font-semibold text-white">
                          {data.integrations.gsc.totals.position.toFixed(1)}
                        </p>
                      </div>
                    </div>
                    {(data.integrations.gsc.topQueries ?? []).length > 0 && (
                      <details className="space-y-2 text-xs"><summary className="cursor-pointer text-neutral-300 py-2">Top search queries</summary>
                        {data.integrations.gsc.topQueries!.slice(0, 5).map((q) => (
                          <div key={q.query} className="flex gap-2 justify-between text-neutral-300 break-all border-b border-white/5 pb-1">
                            <span>{q.query}</span>
                            <span>{q.clicks} clicks · {q.impressions} impr.</span>
                          </div>
                        ))}
                      </details>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    {data.integrations.gsc.reason || 'Configure GSC_SITE_URL and authorize Search Console read access.'}
                  </p>
                )}
              </div>
            </div>


            <details className="rounded-2xl border border-white/10 bg-[#151518] p-4"><summary className="text-sm font-semibold cursor-pointer">Google Business connection &amp; activity</summary>
              <p className="text-xs text-neutral-400 mt-3">Connection: {data.integrations.gbp.connectionStatus} · {data.integrations.gbp.syncMode}</p>
              {data.integrations.gbp.reason && <p className="mt-2 text-xs text-neutral-400">{data.integrations.gbp.reason}</p>}
              {canOpen('gbp') && <button type="button" onClick={() => navigate('gbp')} className="text-sm text-white underline mt-3">Google Business settings</button>}
              <div className="pt-4 space-y-2">{data.overview.recentActivity.length === 0 ? <p className="text-xs text-neutral-400">No recent changes.</p> : data.overview.recentActivity.map(log => <div key={log.id} className="border-t border-white/10 pt-2 flex flex-wrap justify-between gap-1 text-xs"><span>{log.action} · {log.entityType}</span><span className="text-neutral-400">{new Date(log.createdAt).toLocaleString('en-IN')}</span><span className="w-full text-neutral-500 break-all">{log.actorEmail}</span></div>)}</div>
            </details>
          </div>}
          {data && activeTab !== 'overview' && activeTab !== 'analytics' && activeTab !== 'services' && <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">{activeLabel}</h1>}

          {data && activeTab === 'packages' && <PackageManager csrfToken={initialUser.csrfToken} packages={data.cms.packages} r2Configured={Boolean(data.overview.r2Configured)} onRefresh={loadDashboard}/>}
        {data && activeTab === 'services' && (
          <ServicesManager
            csrfToken={initialUser.csrfToken}
            categories={data.cms.categories}
            services={data.cms.services}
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
      {moreOpen && <div className="lg:hidden fixed inset-0 z-50 bg-black/60" onClick={() => setMoreOpen(false)}>
        <section role="dialog" aria-modal="true" aria-label="More admin options" onClick={event=>event.stopPropagation()} className="absolute inset-x-2 bottom-[calc(74px+env(safe-area-inset-bottom))] max-h-[70dvh] overflow-y-auto rounded-[24px] bg-[#19191c] border border-white/15 shadow-2xl p-4">
          <div className="flex items-center justify-between mb-3"><div><h2 className="text-base font-semibold">More</h2><p className="text-xs text-neutral-400 break-all mt-0.5">{initialUser.email}</p></div><button type="button" aria-label="Close menu" onClick={()=>setMoreOpen(false)} className="h-10 w-10 rounded-xl bg-white/5 grid place-items-center"><X className="w-4 h-4"/></button></div>
          <div className="grid grid-cols-2 gap-2">{secondaryTabs.map(({key,label,icon:Icon}) => <button key={key} type="button" onClick={()=>navigate(key)} className={`rounded-xl p-3 text-left flex items-center gap-2 text-xs font-medium min-h-12 ${activeTab===key?'bg-white text-black':'bg-white/5 text-white'}`}><Icon className="w-4 h-4 shrink-0"/>{label}</button>)}</div>
          <button type="button" onClick={handleLogout} className="text-red-300 text-sm flex items-center gap-2 mt-3 w-full rounded-xl bg-red-500/10 px-3 py-3"><LogOut className="w-4 h-4"/> Sign out</button>
        </section>
      </div>}
      <nav aria-label="Admin navigation" className="lg:hidden fixed z-[60] inset-x-0 bottom-0 border-t border-white/10 bg-[#111113]/95 backdrop-blur-xl px-2 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))] flex justify-around">
        {primaryTabs.map(({key,label,icon:Icon}) => <button key={key} type="button" aria-current={activeTab===key?'page':undefined} onClick={()=>navigate(key)} className={`flex-1 min-w-0 min-h-12 flex flex-col items-center justify-center gap-1 rounded-xl px-1 ${activeTab===key&&!moreOpen?'bg-white/10 text-white':'text-neutral-400'}`}><Icon className="w-5 h-5"/><span className="text-[10px] font-medium">{label}</span></button>)}
        <button type="button" aria-expanded={moreOpen} onClick={()=>setMoreOpen(!moreOpen)} className={`flex-1 min-h-12 flex flex-col items-center justify-center gap-1 rounded-xl px-1 ${moreOpen||secondaryTabs.some(t=>t.key===activeTab)?'bg-white/10 text-white':'text-neutral-400'}`}><Menu className="w-5 h-5"/><span className="text-[10px] font-medium">More</span></button>
      </nav>
    </div>
  );
};
