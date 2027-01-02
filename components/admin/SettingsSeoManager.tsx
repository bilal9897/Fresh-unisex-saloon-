'use client';

import React, { useState } from 'react';
import { Globe, Plus, Save, Trash2, ArrowRight, ShieldAlert } from 'lucide-react';
import { SITE_URL } from '@/lib/site-config';
import {
  RedirectRecord,
  SeoPageRecord,
  SiteSettings,
  SpecialHourEntry,
  TeamMemberEntry,
} from '@/lib/types';

interface SettingsSeoManagerProps {
  csrfToken: string;
  settings: SiteSettings;
  seoPages: SeoPageRecord[];
  redirects: RedirectRecord[];
  onRefresh: () => Promise<void>;
}

export const SettingsSeoManager: React.FC<SettingsSeoManagerProps> = ({
  csrfToken,
  settings,
  seoPages,
  redirects,
  onRefresh,
}) => {
  const [view, setView] = useState<'business' | 'seo' | 'redirects'>('business');
  const [form, setForm] = useState<SiteSettings>(settings);
  const [slotsText, setSlotsText] = useState(settings.bookingTimeSlots.join(', '));
  const [specialHours, setSpecialHours] = useState<SpecialHourEntry[]>(settings.specialHours);
  const [teamMembers, setTeamMembers] = useState<TeamMemberEntry[]>(settings.teamMembers);
  const [statusMsg, setStatusMsg] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  // SEO editor state
  const [selectedRoute, setSelectedRoute] = useState<string>(seoPages[0]?.routePath || '/');
  const activeSeo = seoPages.find((p) => p.routePath === selectedRoute) || seoPages[0];
  const [seoTitle, setSeoTitle] = useState(activeSeo?.title || '');
  const [seoDesc, setSeoDesc] = useState(activeSeo?.metaDescription || '');
  const [ogTitle, setOgTitle] = useState(activeSeo?.ogTitle || '');
  const [ogDesc, setOgDesc] = useState(activeSeo?.ogDescription || '');
  const [ogImage, setOgImage] = useState(activeSeo?.ogImage || '');
  const [canonicalPath, setCanonicalPath] = useState(activeSeo?.canonicalPath || '/');
  const [noindex, setNoindex] = useState(Boolean(activeSeo?.noindex));

  // Redirect creation state
  const [newSourcePath, setNewSourcePath] = useState('');
  const [newTargetUrl, setNewTargetUrl] = useState(`${SITE_URL}/`);
  const [newStatusCode, setNewStatusCode] = useState<301 | 302>(301);
  const [newNote, setNewNote] = useState('');

  const selectSeoRoute = (route: string) => {
    setSelectedRoute(route);
    const match = seoPages.find((p) => p.routePath === route);
    if (match) {
      setSeoTitle(match.title);
      setSeoDesc(match.metaDescription);
      setOgTitle(match.ogTitle);
      setOgDesc(match.ogDescription);
      setOgImage(match.ogImage);
      setCanonicalPath(match.canonicalPath);
      setNoindex(match.noindex);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setStatusMsg('');
    try {
      const bookingTimeSlots = slotsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          kind: 'settings',
          brandName: form.brandName,
          subBrandName: form.subBrandName,
          tagline: form.tagline,
          headline: form.headline,
          subheadline: form.subheadline,
          phone: form.phone,
          whatsappNumber: form.whatsappNumber,
          email: form.email,
          addressLine: form.addressLine,
          landmark: form.landmark,
          locality: form.locality,
          region: form.region,
          postalCode: form.postalCode,
          latitude: Number(form.latitude),
          longitude: Number(form.longitude),
          mapsEmbedUrl: form.mapsEmbedUrl,
          mapsPlaceUrl: form.mapsPlaceUrl,
          googleReviewUrl: form.googleReviewUrl,
          instagramHandle: form.instagramHandle,
          instagramUrl: form.instagramUrl,
          openingTime: form.openingTime,
          closingTime: form.closingTime,
          hoursDisplay: form.hoursDisplay,
          specialHours,
          aboutEyebrow: form.aboutEyebrow,
          aboutHeading: form.aboutHeading,
          aboutSummary: form.aboutSummary,
          experienceStat: form.experienceStat,
          milestoneStat: form.milestoneStat,
          teamStat: form.teamStat,
          teamMembers,
          bookingTimeSlots,
          heroVideoUrl: form.heroVideoUrl,
          heroDesktopImage: form.heroDesktopImage,
          heroMobileImage: form.heroMobileImage,
          logoUrl: form.logoUrl,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Failed to save settings');
      setStatusMsg('Business settings published live (cache revalidated).');
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveSeoPage = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          kind: 'seo_page',
          routePath: selectedRoute,
          title: seoTitle,
          metaDescription: seoDesc,
          ogTitle,
          ogDescription: ogDesc,
          ogImage,
          canonicalPath,
          noindex,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Failed to save SEO metadata');
      setStatusMsg(`SEO metadata updated for ${selectedRoute}.`);
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'SEO save failed');
    }
  };

  const handleCreateRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/redirects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
        body: JSON.stringify({
          sourcePath: newSourcePath,
          targetUrl: newTargetUrl,
          statusCode: newStatusCode,
          isActive: false,
          note: newNote,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Failed to create redirect');
      setNewSourcePath('');
      setNewNote('');
      setStatusMsg('Redirect rule added (inactive by default for safety).');
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Redirect creation failed');
    }
  };

  const handleToggleRedirect = async (item: RedirectRecord) => {
    setStatusMsg('');
    const res = await fetch('/api/admin/redirects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        id: item.id,
        sourcePath: item.sourcePath,
        targetUrl: item.targetUrl,
        statusCode: item.statusCode,
        isActive: !item.isActive,
        note: item.note,
      }),
    });
    if (res.ok) {
      setStatusMsg(`Redirect ${item.sourcePath} ${!item.isActive ? 'activated' : 'paused'}.`);
      await onRefresh();
    }
  };

  const handleDeleteRedirect = async (item: RedirectRecord) => {
    if (!window.confirm(`Delete redirect rule ${item.sourcePath} -> ${item.targetUrl}?`)) return;
    const res = await fetch(`/api/admin/redirects?id=${encodeURIComponent(item.id)}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    if (res.ok) {
      setStatusMsg(`Deleted redirect ${item.sourcePath}.`);
      await onRefresh();
    }
  };

  const inputClass =
    'w-full rounded-xl bg-black/50 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-white/30';
  const labelClass = 'block text-xs uppercase tracking-wider text-neutral-400 mb-1.5';

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        {([['business','Business'],['seo','SEO'],['redirects','Redirects']] as const).map(([v,label]) => <button key={v} type="button" onClick={() => setView(v)} className={`rounded-xl border border-white/10 px-3 py-2.5 text-xs font-medium min-h-11 ${view === v ? 'bg-white text-black' : 'bg-white/5'}`}>{label}</button>)}
      </div>
      {statusMsg && (
        <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {statusMsg}
        </div>
      )}

      {/* Business Settings */}
      {view === 'business' && <form
        onSubmit={handleSaveSettings}
        className="rounded-3xl border border-white/10 bg-[#121114] p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-lg font-medium text-white">Business Profile &amp; Website Copy</h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Changes publish immediately across public pages, JSON-LD, and footer without redeployment.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 rounded-full bg-white text-black px-5 py-2 text-xs font-semibold hover:bg-neutral-200 transition disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {savingSettings ? 'Publishing...' : 'Publish Business Settings'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>Primary Brand Name</label>
            <input
              className={inputClass}
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Unisex Branch / Service Brand</label>
            <input
              className={inputClass}
              value={form.subBrandName}
              onChange={(e) => setForm({ ...form, subBrandName: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Tagline</label>
            <input
              className={inputClass}
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Homepage Hero Headline</label>
            <input
              className={inputClass}
              value={form.headline}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Public Email</label>
            <input
              type="email"
              className={inputClass}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="md:col-span-3">
            <label className={labelClass}>Hero Subheadline</label>
            <textarea
              rows={2}
              className={inputClass}
              value={form.subheadline}
              onChange={(e) => setForm({ ...form, subheadline: e.target.value })}
            />
          </div>
        </div>

        {/* Contact & Location */}
        <div className="border-t border-white/10 pt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>Phone Number (Display)</label>
            <input
              className={inputClass}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelClass}>WhatsApp Digits (91...)</label>
            <input
              className={inputClass}
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Instagram Handle</label>
            <input
              className={inputClass}
              value={form.instagramHandle}
              onChange={(e) => setForm({ ...form, instagramHandle: e.target.value })}
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Street Address</label>
            <input
              className={inputClass}
              value={form.addressLine}
              onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Landmark</label>
            <input
              className={inputClass}
              value={form.landmark}
              onChange={(e) => setForm({ ...form, landmark: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>City / Locality</label>
            <input
              className={inputClass}
              value={form.locality}
              onChange={(e) => setForm({ ...form, locality: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelClass}>State / Region</label>
            <input
              className={inputClass}
              value={form.region}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Postal Code</label>
            <input
              className={inputClass}
              value={form.postalCode}
              onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Latitude</label>
            <input
              type="number"
              step="0.0000001"
              className={inputClass}
              value={form.latitude}
              onChange={(e) => setForm({ ...form, latitude: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className={labelClass}>Longitude</label>
            <input
              type="number"
              step="0.0000001"
              className={inputClass}
              value={form.longitude}
              onChange={(e) => setForm({ ...form, longitude: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className={labelClass}>Instagram URL</label>
            <input
              className={inputClass}
              value={form.instagramUrl}
              onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Google Maps Place / Directions URL</label>
            <input
              className={inputClass}
              value={form.mapsPlaceUrl}
              onChange={(e) => setForm({ ...form, mapsPlaceUrl: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Google Review URL</label>
            <input
              className={inputClass}
              value={form.googleReviewUrl}
              onChange={(e) => setForm({ ...form, googleReviewUrl: e.target.value })}
            />
          </div>
          <div className="md:col-span-3">
            <label className={labelClass}>Google Maps Embed URL</label>
            <input
              className={inputClass}
              value={form.mapsEmbedUrl}
              onChange={(e) => setForm({ ...form, mapsEmbedUrl: e.target.value })}
            />
          </div>
        </div>

        {/* Hours & Booking Slots */}
        <div className="border-t border-white/10 pt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>Opening Time (HH:MM 24h)</label>
            <input
              className={inputClass}
              pattern="\d{2}:\d{2}"
              value={form.openingTime}
              onChange={(e) => setForm({ ...form, openingTime: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Closing Time (HH:MM 24h)</label>
            <input
              className={inputClass}
              pattern="\d{2}:\d{2}"
              value={form.closingTime}
              onChange={(e) => setForm({ ...form, closingTime: e.target.value })}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Public Hours Label</label>
            <input
              className={inputClass}
              value={form.hoursDisplay}
              onChange={(e) => setForm({ ...form, hoursDisplay: e.target.value })}
            />
          </div>
          <div className="md:col-span-3">
            <label className={labelClass}>Booking Time Slots (comma-separated)</label>
            <input
              className={inputClass}
              value={slotsText}
              onChange={(e) => setSlotsText(e.target.value)}
            />
          </div>
        </div>

        {/* Special Holiday Hours */}
        <div className="border-t border-white/10 pt-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-neutral-400">
              Special &amp; Holiday Hours
            </span>
            <button
              type="button"
              onClick={() =>
                setSpecialHours([...specialHours, { date: '', label: '', hours: '8:30 AM – 9:00 PM', closed: false }])
              }
              className="inline-flex items-center gap-1 text-xs rounded-full border border-white/15 px-3 py-1 text-neutral-200 hover:bg-white/10"
            >
              <Plus className="w-3.5 h-3.5" /> Add Holiday Entry
            </button>
          </div>
          {specialHours.map((entry, idx) => (
            <div key={idx} className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
              <input
                type="date"
                className={inputClass}
                value={entry.date}
                onChange={(e) => {
                  const next = [...specialHours];
                  next[idx] = { ...entry, date: e.target.value };
                  setSpecialHours(next);
                }}
              />
              <input
                placeholder="Holiday Name"
                className={inputClass}
                value={entry.label}
                onChange={(e) => {
                  const next = [...specialHours];
                  next[idx] = { ...entry, label: e.target.value };
                  setSpecialHours(next);
                }}
              />
              <input
                placeholder="Hours or Closed"
                className={inputClass}
                value={entry.hours}
                onChange={(e) => {
                  const next = [...specialHours];
                  next[idx] = { ...entry, hours: e.target.value };
                  setSpecialHours(next);
                }}
              />
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs text-neutral-300">
                  <input
                    type="checkbox"
                    checked={Boolean(entry.closed)}
                    onChange={(e) => {
                      const next = [...specialHours];
                      next[idx] = { ...entry, closed: e.target.checked };
                      setSpecialHours(next);
                    }}
                  />
                  Closed
                </label>
                <button
                  type="button"
                  onClick={() => setSpecialHours(specialHours.filter((_, i) => i !== idx))}
                  className="p-2 rounded-lg text-red-300 hover:bg-red-500/15"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* About & Team */}
        <div className="border-t border-white/10 pt-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>About Eyebrow</label>
              <input
                className={inputClass}
                value={form.aboutEyebrow}
                onChange={(e) => setForm({ ...form, aboutEyebrow: e.target.value })}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>About Heading</label>
              <input
                className={inputClass}
                value={form.aboutHeading}
                onChange={(e) => setForm({ ...form, aboutHeading: e.target.value })}
              />
            </div>
            <div className="md:col-span-3">
              <label className={labelClass}>About Summary</label>
              <textarea
                rows={3}
                className={inputClass}
                value={form.aboutSummary}
                onChange={(e) => setForm({ ...form, aboutSummary: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Stat 1 Label</label>
              <input
                className={inputClass}
                value={form.experienceStat}
                onChange={(e) => setForm({ ...form, experienceStat: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Stat 2 Label</label>
              <input
                className={inputClass}
                value={form.milestoneStat}
                onChange={(e) => setForm({ ...form, milestoneStat: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Stat 3 Label</label>
              <input
                className={inputClass}
                value={form.teamStat}
                onChange={(e) => setForm({ ...form, teamStat: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-neutral-400">Team Members</span>
              <button
                type="button"
                onClick={() =>
                  setTeamMembers([...teamMembers, { name: '', role: 'Senior Stylist', bio: '' }])
                }
                className="inline-flex items-center gap-1 text-xs rounded-full border border-white/15 px-3 py-1 text-neutral-200 hover:bg-white/10"
              >
                <Plus className="w-3.5 h-3.5" /> Add Team Member
              </button>
            </div>
            {teamMembers.map((member, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
                <input
                  placeholder="Name"
                  className={inputClass}
                  value={member.name}
                  onChange={(e) => {
                    const next = [...teamMembers];
                    next[idx] = { ...member, name: e.target.value };
                    setTeamMembers(next);
                  }}
                />
                <input
                  placeholder="Role"
                  className={inputClass}
                  value={member.role}
                  onChange={(e) => {
                    const next = [...teamMembers];
                    next[idx] = { ...member, role: e.target.value };
                    setTeamMembers(next);
                  }}
                />
                <input
                  placeholder="Short bio"
                  className={inputClass}
                  value={member.bio || ''}
                  onChange={(e) => {
                    const next = [...teamMembers];
                    next[idx] = { ...member, bio: e.target.value };
                    setTeamMembers(next);
                  }}
                />
                <button
                  type="button"
                  onClick={() => setTeamMembers(teamMembers.filter((_, i) => i !== idx))}
                  className="justify-self-start p-2 rounded-lg text-red-300 hover:bg-red-500/15"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </form>}

      {/* SEO Metadata Editor */}
      {view === 'seo' && <form
        onSubmit={handleSaveSeoPage}
        className="rounded-3xl border border-white/10 bg-[#121114] p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-neutral-300" />
            <div>
              <h2 className="text-lg font-medium text-white">Local SEO &amp; Open Graph Manager</h2>
              <p className="text-xs text-neutral-400">
                Canonical base: <code className="text-neutral-200">{SITE_URL}</code>
              </p>
            </div>
          </div>
          <select
            className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-sm text-white"
            value={selectedRoute}
            onChange={(e) => selectSeoRoute(e.target.value)}
          >
            {seoPages.map((p) => (
              <option key={p.routePath} value={p.routePath}>
                {p.routePath}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>SEO Title</label>
            <input
              className={inputClass}
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Canonical Path</label>
            <input
              className={inputClass}
              value={canonicalPath}
              onChange={(e) => setCanonicalPath(e.target.value)}
              required
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Meta Description</label>
            <textarea
              rows={2}
              className={inputClass}
              value={seoDesc}
              onChange={(e) => setSeoDesc(e.target.value)}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Open Graph Title</label>
            <input
              className={inputClass}
              value={ogTitle}
              onChange={(e) => setOgTitle(e.target.value)}
            />
          </div>
          <div>
            <label className={labelClass}>Open Graph Image Path/URL</label>
            <input
              className={inputClass}
              value={ogImage}
              onChange={(e) => setOgImage(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Open Graph Description</label>
            <textarea
              rows={2}
              className={inputClass}
              value={ogDesc}
              onChange={(e) => setOgDesc(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <label className="flex items-center gap-2 text-xs text-neutral-300">
            <input
              type="checkbox"
              checked={noindex}
              onChange={(e) => setNoindex(e.target.checked)}
            />
            Exclude this route from search indexing (noindex)
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-full bg-white text-black px-5 py-2 text-xs font-semibold hover:bg-neutral-200 transition"
          >
            <Save className="w-3.5 h-3.5" /> Save Page SEO
          </button>
        </div>
      </form>}

      {/* Redirect Manager */}
      {view === 'redirects' && <div className="rounded-3xl border border-white/10 bg-[#121114] p-4 sm:p-6 space-y-5">
        <div className="border-b border-white/10 pb-4">
          <h2 className="text-lg font-medium text-white">301 / 302 Redirect Manager</h2>
          <p className="text-xs text-neutral-400 mt-1 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            Future domain migration rules to <code className="text-neutral-200">freshsalon.in</code> remain paused until domain purchase &amp; cutover approval.
          </p>
        </div>

        <form onSubmit={handleCreateRedirect} className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
          <div>
            <label className={labelClass}>Source Path</label>
            <input
              placeholder="/old-page"
              className={inputClass}
              value={newSourcePath}
              onChange={(e) => setNewSourcePath(e.target.value)}
              required
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Target URL / Path</label>
            <input
              placeholder={`${SITE_URL}/services`}
              className={inputClass}
              value={newTargetUrl}
              onChange={(e) => setNewTargetUrl(e.target.value)}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Code</label>
            <select
              className={inputClass}
              value={newStatusCode}
              onChange={(e) => setNewStatusCode(Number(e.target.value) === 302 ? 302 : 301)}
            >
              <option value={301}>301 Permanent</option>
              <option value={302}>302 Temporary</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-white/10 border border-white/15 px-4 py-2.5 text-xs font-medium text-white hover:bg-white/20"
          >
            Add Rule
          </button>
          <div className="md:col-span-5">
            <input
              placeholder="Optional migration note..."
              className={inputClass}
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
            />
          </div>
        </form>

        <div className="space-y-2">
          {redirects.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-xs"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-white font-medium">
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[11px]">{r.statusCode}</span>
                  <span>{r.sourcePath}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-neutral-500" />
                  <span className="text-neutral-300">{r.targetUrl}</span>
                </div>
                {r.note && <p className="text-neutral-500">{r.note}</p>}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleRedirect(r)}
                  className={`rounded-full px-3 py-1 font-medium border ${
                    r.isActive
                      ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
                      : 'bg-neutral-800 border-white/10 text-neutral-400'
                  }`}
                >
                  {r.isActive ? 'Active' : 'Inactive'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteRedirect(r)}
                  className="p-1.5 rounded-lg text-red-300 hover:bg-red-500/15"
                  title="Delete redirect"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>}
    </div>
  );
};
