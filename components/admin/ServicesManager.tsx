'use client';

import React, { useRef, useState } from 'react';
import { ListPagination } from './ListPagination';
import { ArrowUp, ArrowDown, Plus, Trash2, Eye, EyeOff, Upload, Save, MoreHorizontal, Pencil, X } from 'lucide-react';
import { ServiceCategoryRecord, ServiceRecord } from '@/lib/types';
import { optimizeImageForUpload } from '@/lib/client-image-optimize';

interface ServicesManagerProps {
  csrfToken: string;
  categories: ServiceCategoryRecord[];
  services: ServiceRecord[];
  r2Configured?: boolean;
  onRefresh: () => Promise<void>;
}

export const ServicesManager: React.FC<ServicesManagerProps> = ({
  csrfToken,
  categories,
  services,
  r2Configured = false,
  onRefresh,
}) => {
  const [statusMsg, setStatusMsg] = useState('');
  const actionsDialog = useRef<HTMLDialogElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const selectedService = services.find(s => s.id === selectedId);
  const selectedIndex = services.findIndex(s => s.id === selectedId);
  const [previewService, setPreviewService] = useState<ServiceRecord | null>(null);

  const [view, setView] = useState<'list' | 'form' | 'category'>('list');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const filtered = services.filter(s => (s.name + ' ' + s.description + ' ' + (categories.find(c => c.id === s.categoryId)?.title || '')).toLowerCase().includes(query.toLowerCase().trim()));
  const currentPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / 8) - 1));
  // New Category form
  const [catTitle, setCatTitle] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catSubtitle, setCatSubtitle] = useState('');

  // Service form (create or edit)
  const [editingSvcId, setEditingSvcId] = useState<string | null>(null);
  const [svcCatId, setSvcCatId] = useState<string>(categories[0]?.id || 'cat-haircuts');
  const [svcName, setSvcName] = useState('');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcPrice, setSvcPrice] = useState('200');
  const [svcOrigPrice, setSvcOrigPrice] = useState('');
  const [svcDuration, setSvcDuration] = useState('');
  const [svcImage, setSvcImage] = useState('');
  const [svcPublished, setSvcPublished] = useState(true);
  const [svcPopular, setSvcPopular] = useState(false);

  const resetService = () => {
    setEditingSvcId(null); setSvcCatId(categories[0]?.id || 'cat-haircuts'); setSvcName(''); setSvcDesc(''); setSvcPrice('200'); setSvcOrigPrice(''); setSvcDuration(''); setSvcImage(''); setSvcPublished(true); setSvcPopular(false); setPreviewService(null);
  };
  const apiCall = async (url: string, method: string, body?: unknown) => {
    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok) throw new Error(json.error || 'Request failed');
    return json;
  };

  const handleUploadServiceImage = async (file: File) => {
    setStatusMsg('Optimizing & uploading image...');
    try {
      const optimized = await optimizeImageForUpload(file, 'image/webp', 1200, 0.84);
      const fd = new FormData();
      fd.append('file', optimized.file);
      fd.append('folder', 'services');
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrfToken },
        body: fd,
      });
      const json = (await res.json()) as { mediaUrl?: string; error?: string };
      if (!res.ok || !json.mediaUrl) throw new Error(json.error || 'Upload failed');
      setSvcImage(json.mediaUrl);
      setStatusMsg('Service image uploaded to R2.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiCall('/api/admin/services', 'POST', {
        kind: 'category',
        title: catTitle,
        slug: catSlug || catTitle,
        subtitle: catSubtitle,
        sortOrder: categories.length + 1,
        isPublished: true,
      });
      setCatTitle('');
      setCatSlug('');
      setCatSubtitle('');
      setStatusMsg('Category created and published.');
      setView('list');
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Error creating category');
    }
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        kind: 'service',
        ...(editingSvcId ? { id: editingSvcId } : {}),
        categoryId: svcCatId,
        name: svcName,
        description: svcDesc,
        priceInr: Number(svcPrice) || 0,
        originalPriceInr: svcOrigPrice ? Number(svcOrigPrice) : null,
        durationMinutes: svcDuration ? Number(svcDuration) : null,
        imageUrl: svcImage,
        isPublished: svcPublished,
        isPopular: svcPopular,
      };
      await apiCall('/api/admin/services', editingSvcId ? 'PATCH' : 'POST', payload);
      resetService();
      setView('list');
      setStatusMsg(editingSvcId ? 'Service updated live.' : 'Service added live.');
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Error saving service');
    }
  };

  const handleMoveService = async (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= services.length) return;
    const copy = [...services];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    await apiCall('/api/admin/services', 'PATCH', {
      kind: 'reorder',
      table: 'services',
      orderedIds: copy.map((s) => s.id),
    });
    await onRefresh();
  };

  const handleToggleServicePublish = async (svc: ServiceRecord) => {
    await apiCall('/api/admin/services', 'PATCH', {
      ...svc,
      kind: 'service',
      isPublished: !svc.isPublished,
    });
    await onRefresh();
  };

  const handleDeleteService = async (id: string, name: string) => {
    if (!window.confirm(`Delete service "${name}"? This immediately removes it from the public site.`)) return;
    await apiCall(`/api/admin/services?id=${encodeURIComponent(id)}&kind=service`, 'DELETE');
    await onRefresh();
  };

  const editService = (svc: ServiceRecord) => {
    setEditingSvcId(svc.id); setView('form'); setPreviewService(null);
    setSvcCatId(svc.categoryId); setSvcName(svc.name); setSvcDesc(svc.description);
    setSvcPrice(String(svc.priceInr));
    setSvcOrigPrice(svc.originalPriceInr != null ? String(svc.originalPriceInr) : '');
    setSvcDuration(svc.durationMinutes != null ? String(svc.durationMinutes) : '');
    setSvcImage(svc.imageUrl); setSvcPublished(svc.isPublished); setSvcPopular(svc.isPopular);
    window.scrollTo({top: 0, behavior: 'instant'});
  };

  const openActions = (svc: ServiceRecord) => {
    setSelectedId(svc.id);
    actionsDialog.current?.showModal();
  };

  const runCardAction = async (action: () => Promise<void>) => {
    if (actionBusy) return;
    setActionBusy(true);
    setStatusMsg('');
    try { await action(); actionsDialog.current?.close(); }
    catch (err) { actionsDialog.current?.close(); setStatusMsg(err instanceof Error ? err.message : 'Unable to update service. Try again.'); }
    finally { setActionBusy(false); }
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <button type="button" onClick={() => setView('list')} className={`rounded-xl border border-white/10 px-3 py-2.5 text-xs font-medium min-h-11 ${view === 'list' ? 'bg-white text-black' : 'bg-white/5'}`}>Services</button>
        <button type="button" onClick={() => { resetService(); setView('form'); }} className={`rounded-xl border border-white/10 px-3 py-2.5 text-xs font-medium min-h-11 ${view === 'form' ? 'bg-white text-black' : 'bg-white/5'}`}>+ Service</button>
        <button type="button" onClick={() => setView('category')} className={`rounded-xl border border-white/10 px-3 py-2.5 text-xs font-medium min-h-11 ${view === 'category' ? 'bg-white text-black' : 'bg-white/5'}`}>+ Category</button>
      </div>
      {statusMsg && (
        <div className="rounded-xl border border-bronze/40 bg-[#18181d] px-4 py-2.5 text-xs font-mono text-bronze">
          {statusMsg}
        </div>
      )}

      {/* Service Create / Edit Form */}
      {view === 'form' && <form onSubmit={handleSaveService} className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-archivo text-base text-white">
            {editingSvcId ? 'Edit Service' : 'Add New Service'}
          </h2>
          {(
            <button
              type="button"
              onClick={() => {
                resetService(); setView('list');
              }}
              className="text-xs font-mono text-muted-foreground hover:text-white"
            >
              Cancel
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={svcCatId}
            onChange={(e) => setSvcCatId(e.target.value)}
            className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Service name"
            value={svcName}
            onChange={(e) => setSvcName(e.target.value)}
            className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white"
          />
          <input
            type="number"
            required
            min={0}
            placeholder="Price (INR)"
            value={svcPrice}
            onChange={(e) => setSvcPrice(e.target.value)}
            className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white font-mono"
          />
          <input
            type="number"
            min={0}
            placeholder="Original Price (optional)"
            value={svcOrigPrice}
            onChange={(e) => setSvcOrigPrice(e.target.value)}
            className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white font-mono"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Description"
            value={svcDesc}
            onChange={(e) => setSvcDesc(e.target.value)}
            className="sm:col-span-2 rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white"
          />
          <input
            type="number"
            min={1}
            placeholder="Duration (minutes, optional)"
            value={svcDuration}
            onChange={(e) => setSvcDuration(e.target.value)}
            className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white font-mono"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Image URL (or upload)"
            value={svcImage}
            onChange={(e) => setSvcImage(e.target.value)}
            className="flex-1 min-w-[200px] rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white"
          />
          <label
            className={`px-3.5 py-2 rounded-xl border border-white/15 text-xs font-mono inline-flex items-center gap-1.5 ${
              r2Configured
                ? 'bg-white/5 hover:bg-white/10 text-white cursor-pointer'
                : 'bg-white/[0.02] text-neutral-500 cursor-not-allowed opacity-50'
            }`}
          >
            <Upload className="h-3.5 w-3.5 text-bronze" />
            <span>{r2Configured ? 'Upload Image' : 'Upload Disabled (R2 Pending)'}</span>
            <input
              type="file"
              disabled={!r2Configured}
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUploadServiceImage(f);
              }}
            />
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-neutral-300">
            <input type="checkbox" checked={svcPublished} onChange={(e) => setSvcPublished(e.target.checked)} />
            Published
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-neutral-300">
            <input type="checkbox" checked={svcPopular} onChange={(e) => setSvcPopular(e.target.checked)} />
            Popular
          </label>
          <button
            type="button"
            onClick={() =>
              setPreviewService({
                id: 'preview',
                categoryId: svcCatId,
                slug: 'preview',
                name: svcName || 'Service Preview',
                description: svcDesc,
                priceInr: Number(svcPrice) || 0,
                originalPriceInr: svcOrigPrice ? Number(svcOrigPrice) : null,
                priceDisplay: `₹${(Number(svcPrice) || 0).toLocaleString('en-IN')}`,
                durationMinutes: svcDuration ? Number(svcDuration) : null,
                isPopular: svcPopular,
                isFeatured: true,
                isPublished: svcPublished,
                sortOrder: 0,
                imageUrl: svcImage || '/images/gallery/new-gallery-1.webp',
                features: [],
              })
            }
            className="px-3.5 py-2 rounded-xl border border-white/15 text-xs text-neutral-200 hover:border-bronze"
          >
            Preview
          </button>
          <button type="submit" className="ios-btn-dark-pill !py-2 !px-4 text-xs font-bold hover:border-bronze">
            <Save className="h-3.5 w-3.5 text-bronze" />
            <span>{editingSvcId ? 'Update & Publish' : 'Add Service'}</span>
          </button>
        </div>
      </form>}

      {view === 'form' && previewService && (
        <div className="rounded-2xl border border-bronze/40 bg-[#18181d] p-4 flex items-center justify-between gap-4">
          <div>
            <span className="font-mono text-[10px] text-bronze uppercase">LIVE CARD PREVIEW</span>
            <p className="font-archivo text-base text-white">{previewService.name} — {previewService.priceDisplay}</p>
            <p className="text-xs text-neutral-400">{previewService.description}</p>
          </div>
          <button type="button" onClick={() => setPreviewService(null)} className="text-xs font-mono text-neutral-400 hover:text-white">
            Close Preview
          </button>
        </div>
      )}

      {/* Two-column mobile service cards */}
      {view === 'list' && <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-white">Services</h2>
          <span className="text-xs text-neutral-400">{filtered.length} {filtered.length === 1 ? 'service' : 'services'}</span>
        </div>
        <input type="search" aria-label="Search services" placeholder="Search name or category" value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} className="w-full rounded-xl bg-[#141417] border border-white/10 p-3 text-white text-sm" />
        {!filtered.length && <p className="text-sm text-neutral-400">No matching services.</p>}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3">
          {filtered.slice(currentPage*8, currentPage*8+8).map((svc) => (
            <article key={svc.id} className="min-w-0 rounded-2xl border border-white/10 bg-[#151518] p-3 flex flex-col gap-2.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${svc.isPublished ? 'bg-emerald-400' : 'bg-amber-400'}`}/>
                <span className={`text-[11px] leading-tight ${svc.isPublished ? 'text-emerald-300' : 'text-amber-300'}`}>{svc.isPublished ? 'Published' : 'Hidden'}</span>
              </div>
              <div className="min-w-0 space-y-1">
                <h3 className="text-[14px] leading-snug font-semibold text-white break-words [overflow-wrap:anywhere]">{svc.name}</h3>
                <p className="text-lg sm:text-xl font-semibold tracking-tight leading-tight text-white tabular-nums break-words">{svc.priceDisplay}</p>
                {svc.description && <p className="text-xs leading-relaxed text-neutral-400 line-clamp-2 break-words [overflow-wrap:anywhere]">{svc.description}</p>}
              </div>
              <div className="mt-auto flex items-stretch gap-2 pt-1">
                <button type="button" onClick={() => editService(svc)} aria-label={`Edit ${svc.name}`} className="min-w-0 flex-1 min-h-11 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1.5">
                  <Pencil className="w-3.5 h-3.5 shrink-0"/> Edit
                </button>
                <button type="button" onClick={() => openActions(svc)} disabled={actionBusy} aria-label={`More actions for ${svc.name}`} className="size-11 shrink-0 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-white grid place-items-center">
                  <MoreHorizontal className="w-5 h-5"/>
                </button>
              </div>
            </article>
          ))}
        </div>
        <ListPagination page={currentPage} count={filtered.length} pageSize={8} onChange={setPage} />
      </section>}

      <dialog ref={actionsDialog} aria-labelledby="service-actions-title" onClose={() => setSelectedId(null)} onClick={e => { if (e.target === e.currentTarget && !actionBusy) actionsDialog.current?.close(); }} className="m-0 mx-auto mt-auto mb-[max(16px,env(safe-area-inset-bottom))] w-[calc(100%_-_24px)] max-w-sm rounded-3xl border border-white/15 bg-[#1b1b1e] text-white p-4 shadow-2xl backdrop:bg-black/70">
        {selectedService && <div className="space-y-3">
          <div className="flex justify-between items-start gap-3">
            <div className="min-w-0"><h3 id="service-actions-title" className="font-semibold text-base break-words">{selectedService.name}</h3><p className="text-xs text-neutral-400 mt-1">{selectedService.priceDisplay} · Service actions</p></div>
            <button type="button" aria-label="Close service actions" disabled={actionBusy} onClick={() => actionsDialog.current?.close()} className="size-11 shrink-0 grid place-items-center rounded-xl bg-white/5"><X className="size-4"/></button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={actionBusy || selectedIndex <= 0} onClick={() => void runCardAction(() => handleMoveService(selectedIndex,-1))} className="min-h-12 rounded-xl bg-white/5 disabled:opacity-40 flex items-center justify-center gap-2 text-sm"><ArrowUp className="size-4"/> Move up</button>
            <button type="button" disabled={actionBusy || selectedIndex >= services.length-1} onClick={() => void runCardAction(() => handleMoveService(selectedIndex,1))} className="min-h-12 rounded-xl bg-white/5 disabled:opacity-40 flex items-center justify-center gap-2 text-sm"><ArrowDown className="size-4"/> Move down</button>
          </div>
          <button type="button" disabled={actionBusy} onClick={() => void runCardAction(() => handleToggleServicePublish(selectedService))} className="min-h-12 w-full rounded-xl bg-white/5 flex items-center gap-3 px-3 text-sm">{selectedService.isPublished ? <EyeOff className="size-4"/> : <Eye className="size-4"/>}{selectedService.isPublished ? 'Hide from website' : 'Publish on website'}</button>
          <button type="button" disabled={actionBusy} onClick={() => void runCardAction(() => handleDeleteService(selectedService.id,selectedService.name))} className="min-h-12 w-full rounded-xl bg-red-500/10 text-red-300 flex items-center gap-3 px-3 text-sm"><Trash2 className="size-4"/> Delete service</button>
        </div>}
      </dialog>

      {/* Add Category */}
      {view === 'category' && <div className="grid grid-cols-1 gap-5">
        <form onSubmit={handleCreateCategory} className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-3">
          <h3 className="font-archivo text-sm text-white">Create Service Category</h3>
          <input type="text" required placeholder="Category title" value={catTitle} onChange={(e) => setCatTitle(e.target.value)} className="w-full rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
          <input type="text" placeholder="URL slug (e.g. bridal-care)" value={catSlug} onChange={(e) => setCatSlug(e.target.value)} className="w-full rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white font-mono" />
          <input type="text" placeholder="Subtitle" value={catSubtitle} onChange={(e) => setCatSubtitle(e.target.value)} className="w-full rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
          <button type="submit" className="ios-btn-dark-pill !py-2 !px-4 text-xs font-bold">
            <Plus className="h-3.5 w-3.5 text-bronze" />
            <span>Create Category</span>
          </button>
        </form>

      </div>}
    </div>
  );
};
