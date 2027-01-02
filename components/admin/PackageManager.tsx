'use client';

import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Save, Trash2, Upload } from 'lucide-react';
import { PackageRecord } from '@/lib/types';
import { optimizeImageForUpload } from '@/lib/client-image-optimize';

interface Props {
  csrfToken: string;
  packages: PackageRecord[];
  r2Configured: boolean;
  onRefresh: () => Promise<void>;
}

const empty = () => ({
  name: '', description: '', price: '', original: '', badge: '', savings: '',
  duration: '', includes: '', image: '', published: true,
});
const field = 'w-full min-w-0 rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2.5 text-sm text-white';
const control = 'min-h-10 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-white disabled:opacity-40';

export function PackageManager({ csrfToken, packages, r2Configured, onRefresh }: Props) {
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<PackageRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const set = <K extends keyof ReturnType<typeof empty>>(key: K, value: ReturnType<typeof empty>[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  async function api(method: string, body?: unknown, id?: string) {
    const res = await fetch('/api/admin/packages' + (id ? '?id=' + encodeURIComponent(id) : ''), {
      method,
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({})) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) throw new Error(data.error || 'Package request failed.');
  }

  async function action(work: () => Promise<void>, message: string) {
    if (busy) return;
    setBusy(true);
    setStatus('');
    try {
      await work();
      try {
        await onRefresh();
        setStatus(message);
      } catch {
        setStatus('Saved, but the list could not refresh. Reload this page.');
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Package request failed.');
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setEditing(null);
    setForm(empty());
    setFormOpen(false);
  }

  function edit(pkg: PackageRecord) {
    setEditing(pkg);
    setFormOpen(true);
    setForm({
      name: pkg.name, description: pkg.description, price: String(pkg.priceInr),
      original: pkg.originalPriceInr == null ? '' : String(pkg.originalPriceInr),
      badge: pkg.badge, savings: pkg.savingsText === (pkg.originalPriceInr != null && pkg.originalPriceInr > pkg.priceInr ? 'Save ₹' + (pkg.originalPriceInr - pkg.priceInr).toLocaleString('en-IN') : '') ? '' : pkg.savingsText,
      duration: pkg.durationMinutes == null ? '' : String(pkg.durationMinutes),
      includes: pkg.includes.join('\n'), image: pkg.imageUrl, published: pkg.isPublished,
    });
    window.scrollTo(0, 0);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    const price = Number(form.price);
    const original = form.original === '' ? null : Number(form.original);
    const includes = form.includes.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    if (original != null && original < price) { setStatus('Original price must be at least the package price.'); return; }
    if (includes.length > 20 || includes.some((s) => s.length > 120)) { setStatus('Use at most 20 included services, each up to 120 characters.'); return; }
    void action(async () => {
      await api(editing ? 'PATCH' : 'POST', {
        ...(editing ? { id: editing.id, slug: editing.slug, sortOrder: editing.sortOrder } : {}),
        name: form.name.trim(), description: form.description.trim(), priceInr: price,
        originalPriceInr: original, badge: form.badge.trim(), savingsText: form.savings.trim(),
        durationMinutes: form.duration ? Number(form.duration) : null,
        includes, imageUrl: form.image.trim(), isPublished: form.published,
      });
      reset();
    }, editing ? 'Package updated.' : 'Package created.');
  }

  async function upload(file: File) {
    if (busy) return;
    setBusy(true);
    setStatus('Optimizing and uploading image…');
    try {
      const optimized = await optimizeImageForUpload(file, 'image/webp', 1200, 0.84);
      const fd = new FormData();
      fd.append('file', optimized.file);
      fd.append('folder', 'packages');
      const response = await fetch('/api/admin/upload', { method: 'POST', headers: { 'X-CSRF-Token': csrfToken }, body: fd });
      const data = await response.json() as { mediaUrl?: string; error?: string };
      if (!response.ok || !data.mediaUrl) throw new Error(data.error || 'Upload failed.');
      set('image', data.mediaUrl);
      setStatus('Image uploaded. Save the package to publish it.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Upload failed.');
    } finally { setBusy(false); }
  }

  function move(index: number, delta: number) {
    const ids = packages.map((p) => p.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void action(() => api('PATCH', { action: 'reorder', orderedIds: ids }), 'Package order updated.');
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-[#141417] p-4 sm:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><h3 className="font-archivo text-lg text-white">Grooming Packages</h3><p className="text-xs text-neutral-400">{packages.filter(p => p.isPublished).length} published · {packages.length} total</p></div>
        <button type="button" className={control} disabled={busy} onClick={() => { reset(); setFormOpen(true); }}><Plus className="inline h-4 w-4 mr-1" /> New package</button>
      </div>
      {status && <p role="status" className="rounded-xl border border-white/15 p-3 text-sm text-white">{status}</p>}
      {!formOpen && <div className="space-y-2">
        {packages.length === 0 && <p className="text-sm text-neutral-400">No packages yet. Tap New package to create one.</p>}
        {packages.map((pkg, i) => (
          <article key={pkg.id} className="rounded-xl border border-white/10 p-3 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><h4 className="text-sm font-semibold text-white break-words">{pkg.name}</h4><p className="text-xs text-neutral-400 break-words">{pkg.description}</p></div>
              <div className="shrink-0 text-right"><p className="text-sm font-semibold text-white">₹{pkg.priceInr.toLocaleString('en-IN')}</p><p className={pkg.isPublished ? 'text-xs text-emerald-400' : 'text-xs text-amber-400'}>{pkg.isPublished ? 'Published' : 'Hidden'}</p></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={control} disabled={busy || i === 0 || !!editing} aria-label={'Move ' + pkg.name + ' up'} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></button>
              <button type="button" className={control} disabled={busy || i === packages.length - 1 || !!editing} aria-label={'Move ' + pkg.name + ' down'} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></button>
              <button type="button" className={control} disabled={busy || !!editing} onClick={() => void action(() => api('PATCH', { action: 'visibility', id: pkg.id, isPublished: !pkg.isPublished }), pkg.isPublished ? 'Package hidden.' : 'Package published.')}>{pkg.isPublished ? <EyeOff className="inline h-4 w-4 mr-1" /> : <Eye className="inline h-4 w-4 mr-1" />}{pkg.isPublished ? 'Hide' : 'Publish'}</button>
              <button type="button" className={control} disabled={busy} onClick={() => edit(pkg)}>Edit</button>
              <button type="button" className={control + ' !text-red-300'} disabled={busy || !!editing} onClick={() => { if (window.confirm('Permanently delete "' + pkg.name + '"? Hide it instead if you may need it again.')) void action(() => api('DELETE', undefined, pkg.id), 'Package deleted.'); }}><Trash2 className="inline h-4 w-4 mr-1" /> Delete</button>
            </div>
          </article>
        ))}
      </div>}
      {formOpen && <form ref={formRef} onSubmit={save} className="space-y-4 border-t border-white/10 pt-4 scroll-mt-24">
        <div className="flex items-center justify-between gap-2"><h4 className="font-archivo text-base text-white">{editing ? 'Edit ' + editing.name : 'Create package'}</h4><button type="button" className={control} onClick={reset} disabled={busy}>Cancel</button></div>
        <fieldset disabled={busy} className="space-y-3 min-w-0">
          <label className="block text-xs text-neutral-300 space-y-1">Package name<input className={field} required minLength={2} maxLength={160} value={form.name} onChange={e => set('name', e.target.value)} /></label>
          <label className="block text-xs text-neutral-300 space-y-1">Description<textarea className={field} rows={2} maxLength={500} value={form.description} onChange={e => set('description', e.target.value)} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-neutral-300 space-y-1">Price (₹)<input className={field} type="number" min={0} max={500000} step={1} required value={form.price} onChange={e => set('price', e.target.value)} /></label>
            <label className="block text-xs text-neutral-300 space-y-1">Original price (₹)<input className={field} type="number" min={0} max={500000} step={1} value={form.original} onChange={e => set('original', e.target.value)} /></label>
            <label className="block text-xs text-neutral-300 space-y-1">Badge<input className={field} maxLength={60} placeholder="e.g. BEST VALUE" value={form.badge} onChange={e => set('badge', e.target.value)} /></label>
            <label className="block text-xs text-neutral-300 space-y-1">Savings label<input className={field} maxLength={60} placeholder="Auto-calculated if blank" value={form.savings} onChange={e => set('savings', e.target.value)} /></label>
          </div>
          <label className="block text-xs text-neutral-300 space-y-1">Duration (minutes, optional)<input className={field} type="number" min={1} max={600} step={1} value={form.duration} onChange={e => set('duration', e.target.value)} /></label>
          <label className="block text-xs text-neutral-300 space-y-1">Included services (one per line)<textarea className={field} rows={4} value={form.includes} onChange={e => set('includes', e.target.value)} /></label>
          <div className="space-y-2">
            <label className="block text-xs text-neutral-300 space-y-1">Card background image URL (optional)<input className={field} maxLength={500} placeholder="https://… or /images/…" value={form.image} onChange={e => set('image', e.target.value)} /></label>
            <p className="text-xs text-neutral-400">Leave blank for a plain black card. When set, the image covers the entire card.</p>
            {form.image && <button type="button" className={control} onClick={() => set('image', '')}>Remove image</button>}
          </div>
          {r2Configured ? <label className="flex items-center gap-2 text-xs text-neutral-300"><Upload className="h-4 w-4" /><input type="file" accept="image/*" aria-label="Upload package image" onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ''; }} /></label> : <p className="text-xs text-neutral-400">Direct upload requires R2 storage. Existing image paths and HTTPS URLs are supported.</p>}
          {form.image && /^(https:\/\/|\/(?!\/))/.test(form.image) && <div className="relative isolate overflow-hidden h-28 w-full rounded-lg bg-[#141417] border border-white/10 p-3 flex flex-col justify-end">
            <img src={form.image} alt="" className="absolute inset-0 -z-10 w-full h-full object-cover" />
            <div className="absolute inset-0 -z-10 bg-black/65" />
            <p className="font-semibold text-white text-sm">{form.name || 'Package preview'}</p>
            <p className="text-xs text-neutral-200">₹{form.price || '0'}</p>
          </div>}
          <label className="flex items-center gap-2 text-sm text-white"><input type="checkbox" checked={form.published} onChange={e => set('published', e.target.checked)} /> Published on website</label>
          <button type="submit" className="ios-btn-dark-pill !py-2.5 !px-4 text-xs font-bold"><Save className="h-4 w-4 text-bronze" /> {editing ? 'Save changes' : 'Create package'}</button>
        </fieldset>
      </form>}
    </section>
  );
}
