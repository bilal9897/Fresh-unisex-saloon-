'use client';

import React, { useState } from 'react';
import { Globe, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { GbpSyncLogRecord, SiteSettings } from '@/lib/types';
import { SITE_URL } from '@/lib/site-config';

interface GbpManagerProps {
  csrfToken: string;
  oauthConfigured: boolean;
  gbpStatus: {
    connected: boolean;
    apiApprovalRequired?: boolean;
    connectionStatus: string;
    syncMode: string;
    reason?: string;
    reviews?: unknown[];
    posts?: unknown[];
  };
  logs: GbpSyncLogRecord[];
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
}

export const GbpManager: React.FC<GbpManagerProps> = ({
  csrfToken,
  oauthConfigured,
  gbpStatus,
  logs,
  settings,
  onRefresh,
}) => {
  const [syncMode, setSyncMode] = useState<'website_only' | 'gbp_only' | 'both'>(
    (gbpStatus.syncMode as 'website_only' | 'gbp_only' | 'both') || 'website_only'
  );
  const [title, setTitle] = useState(settings.brandName);
  const [phone, setPhone] = useState(settings.phone);
  const [websiteUri, setWebsiteUri] = useState(SITE_URL);
  const [confirmExternal, setConfirmExternal] = useState(false);
  const [postSummary, setPostSummary] = useState('');
  const [msg, setMsg] = useState('');

  const handleSetMode = async (mode: 'website_only' | 'gbp_only' | 'both') => {
    setSyncMode(mode);
    await fetch('/api/admin/gbp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ action: 'set_sync_mode', syncMode: mode }),
    });
    setMsg(`Sync mode set to: ${mode.replace('_', ' ')}`);
    await onRefresh();
  };

  const handleSyncBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmExternal) {
      setMsg('Please check the explicit preview & confirmation box before applying changes.');
      return;
    }
    const res = await fetch('/api/admin/gbp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        action: 'sync_business_info',
        syncMode,
        confirmExternalChange: true,
        title,
        phone,
        websiteUri,
      }),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    setMsg(res.ok ? 'Sync executed and logged.' : json.error || 'Sync blocked or failed.');
    setConfirmExternal(false);
    await onRefresh();
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmExternal) {
      setMsg('Confirm external Google Business Profile post creation first.');
      return;
    }
    const res = await fetch('/api/admin/gbp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        action: 'create_post',
        summary: postSummary,
        callToActionType: 'BOOK',
        actionUrl: `${SITE_URL}/#book`,
        confirmExternalChange: true,
      }),
    });
    const json = (await res.json()) as { error?: string };
    setMsg(res.ok ? 'Google Business Profile post published.' : json.error || 'Post failed.');
    setConfirmExternal(false);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {msg && <div className="rounded-xl border border-bronze/40 bg-[#18181d] px-4 py-2.5 text-xs font-mono text-bronze">{msg}</div>}

      {/* Real Connection Status Card */}
      <div className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {gbpStatus.connected ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-amber-400" />
            )}
            <div>
              <h2 className="font-archivo text-base text-white">Google Business Profile Integration</h2>
              <p className="text-xs font-mono text-muted-foreground">
                Status: {gbpStatus.connected ? 'Connected' : 'Disconnected / Pending API Approval'}
              </p>
            </div>
          </div>

          {oauthConfigured && (
            <a
              href="/api/auth/google/start?mode=integrations"
              className="ios-btn-dark-pill !py-2 !px-4 text-xs font-semibold hover:border-bronze"
            >
              <Globe className="h-3.5 w-3.5 text-bronze" />
              <span>Authorize Google APIs (GA4 / GSC / GBP)</span>
            </a>
          )}
        </div>

        {!gbpStatus.connected && gbpStatus.reason && (
          <p className="rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-3 text-xs text-amber-200 leading-relaxed">
            {gbpStatus.reason}
          </p>
        )}

        {/* Explicit Sync Target Controls */}
        <div className="space-y-2 pt-2 border-t border-white/10">
          <span className="font-mono text-[10px] uppercase tracking-wider text-bronze block">
            EXPLICIT SYNC TARGET CONTROL
          </span>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'website_only' as const, label: 'Update Website Only' },
              { id: 'gbp_only' as const, label: 'Update Google Business Profile Only' },
              { id: 'both' as const, label: 'Update Both (Where Supported)' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => void handleSetMode(m.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                  syncMode === m.id ? 'bg-white text-black' : 'bg-white/5 text-neutral-300 border border-white/10'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Preview & Confirmation Update Form */}
      <form onSubmit={handleSyncBusiness} className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-4">
        <h3 className="font-archivo text-sm text-white">Sync Business Details (With Preview &amp; Confirmation)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Business Title" className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
          <input type="text" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Primary Phone" className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white font-mono" />
          <input type="url" required value={websiteUri} onChange={(e) => setWebsiteUri(e.target.value)} placeholder="Website URL" className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white font-mono" />
        </div>

        <div className="rounded-xl bg-[#0e0e11] border border-white/10 p-3 text-xs font-mono text-neutral-300 space-y-1">
          <span className="text-bronze block">PREVIEW BEFORE APPLYING ({syncMode}):</span>
          <span>Title: {title} | Phone: {phone} | URL: {websiteUri}</span>
        </div>

        <label className="flex items-center gap-2 text-xs text-neutral-300">
          <input type="checkbox" checked={confirmExternal} onChange={(e) => setConfirmExternal(e.target.checked)} />
          <span>I have reviewed the preview above and confirm applying this update.</span>
        </label>

        <button type="submit" className="ios-btn-dark-pill !py-2 !px-4 text-xs font-bold hover:border-bronze">
          <RefreshCw className="h-3.5 w-3.5 text-bronze" />
          <span>Apply Update ({syncMode.replace('_', ' ')})</span>
        </button>
      </form>

      {/* Google Business Post Composer */}
      <form onSubmit={handleCreatePost} className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-3">
        <h3 className="font-archivo text-sm text-white">Create Google Business Profile Post</h3>
        <textarea rows={3} required value={postSummary} onChange={(e) => setPostSummary(e.target.value)} placeholder="Announcement or seasonal grooming update..." className="w-full rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
        <button type="submit" className="ios-btn-dark-pill !py-2 !px-4 text-xs font-bold">
          Publish Post to Google
        </button>
      </form>

      {/* Synchronization Logs */}
      <div className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-3">
        <h3 className="font-archivo text-sm text-white">Synchronization Logs ({logs.length})</h3>
        {logs.length === 0 ? (
          <p className="text-xs text-muted-foreground">No synchronization events logged yet.</p>
        ) : (
          <div className="divide-y divide-white/5 text-xs">
            {logs.map((l) => (
              <div key={l.id} className="py-2.5 flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-white font-semibold">{l.action}</span>{' '}
                  <span className="font-mono text-bronze">[{l.syncMode}]</span>{' '}
                  <span className={l.status === 'success' ? 'text-emerald-400' : 'text-amber-400'}>({l.status})</span>
                  {l.errorMessage && <p className="text-red-300 text-[11px] mt-0.5">{l.errorMessage}</p>}
                  {l.responseSummary && <p className="text-neutral-400 text-[11px] mt-0.5">{l.responseSummary}</p>}
                </div>
                <span className="font-mono text-[10px] text-muted-foreground shrink-0">{l.createdAt}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
