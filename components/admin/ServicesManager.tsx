'use client';

import React, { useState } from 'react';
import { ArrowUp, ArrowDown, Plus, Trash2, Eye, EyeOff, Upload, Save } from 'lucide-react';
import { PackageRecord, ServiceCategoryRecord, ServiceRecord } from '@/lib/types';
import { optimizeImageForUpload } from '@/lib/client-image-optimize';

interface ServicesManagerProps {
  csrfToken: string;
  categories: ServiceCategoryRecord[];
  services: ServiceRecord[];
  packages: PackageRecord[];
  r2Configured?: boolean;
  onRefresh: () => Promise<void>;
}

export const ServicesManager: React.FC<ServicesManagerProps> = ({
  csrfToken,
  categories,
  services,
  packages,
  r2Configured = false,
  onRefresh,
}) => {
  const [statusMsg, setStatusMsg] = useState('');
  const [previewService, setPreviewService] = useState<ServiceRecord | null>(null);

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

  // Package form
  const [pkgName, setPkgName] = useState('');
  const [pkgDesc, setPkgDesc] = useState('');
  const [pkgPrice, setPkgPrice] = useState('');
  const [pkgOrigPrice, setPkgOrigPrice] = useState('');
  const [pkgIncludes, setPkgIncludes] = useState('');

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
      setEditingSvcId(null);
      setSvcName('');
      setSvcDesc('');
      setSvcPrice('200');
      setSvcOrigPrice('');
      setSvcDuration('');
      setSvcImage('');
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

  const handleCreatePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiCall('/api/admin/packages', 'POST', {
        name: pkgName,
        description: pkgDesc,
        priceInr: Number(pkgPrice) || 0,
        originalPriceInr: pkgOrigPrice ? Number(pkgOrigPrice) : null,
        includes: pkgIncludes.split(',').map((s) => s.trim()).filter(Boolean),
        isPublished: true,
      });
      setPkgName('');
      setPkgDesc('');
      setPkgPrice('');
      setPkgOrigPrice('');
      setPkgIncludes('');
      setStatusMsg('Package created.');
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Error creating package');
    }
  };

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div className="rounded-xl border border-bronze/40 bg-[#18181d] px-4 py-2.5 text-xs font-mono text-bronze">
          {statusMsg}
        </div>
      )}

      {/* Service Create / Edit Form */}
      <form onSubmit={handleSaveService} className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-archivo text-base text-white">
            {editingSvcId ? 'Edit Service' : 'Add New Service'}
          </h2>
          {editingSvcId && (
            <button
              type="button"
              onClick={() => {
                setEditingSvcId(null);
                setSvcName('');
              }}
              className="text-xs font-mono text-muted-foreground hover:text-white"
            >
              Cancel Edit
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
      </form>

      {previewService && (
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

      {/* Existing Services List */}
      <div className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-3">
        <h3 className="font-archivo text-base text-white">Services ({services.length})</h3>
        <div className="divide-y divide-white/5">
          {services.map((svc, idx) => (
            <div key={svc.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-sans text-sm font-semibold text-white">{svc.name}</span>
                  <span className="font-mono text-xs text-bronze font-bold">{svc.priceDisplay}</span>
                  {!svc.isPublished && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-950/40 border border-amber-500/30 text-[10px] font-mono text-amber-300">
                      Draft
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate">{svc.description}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => void handleMoveService(idx, -1)} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10" title="Move Up">
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => void handleMoveService(idx, 1)} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10" title="Move Down">
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => void handleToggleServicePublish(svc)} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10" title="Toggle Publish">
                  {svc.isPublished ? <Eye className="h-3.5 w-3.5 text-emerald-400" /> : <EyeOff className="h-3.5 w-3.5 text-amber-400" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingSvcId(svc.id);
                    setSvcCatId(svc.categoryId);
                    setSvcName(svc.name);
                    setSvcDesc(svc.description);
                    setSvcPrice(String(svc.priceInr));
                    setSvcOrigPrice(svc.originalPriceInr != null ? String(svc.originalPriceInr) : '');
                    setSvcDuration(svc.durationMinutes != null ? String(svc.durationMinutes) : '');
                    setSvcImage(svc.imageUrl);
                    setSvcPublished(svc.isPublished);
                    setSvcPopular(svc.isPopular);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-mono text-white"
                >
                  Edit
                </button>
                <button type="button" onClick={() => void handleDeleteService(svc.id, svc.name)} className="p-1.5 rounded-lg bg-red-950/30 hover:bg-red-900/50 text-red-300" title="Delete">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Category & Package Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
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

        <form onSubmit={handleCreatePackage} className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-3">
          <h3 className="font-archivo text-sm text-white">Create Grooming Package ({packages.length} active)</h3>
          <input type="text" required placeholder="Package name" value={pkgName} onChange={(e) => setPkgName(e.target.value)} className="w-full rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
          <div className="grid grid-cols-2 gap-2">
            <input type="number" required placeholder="Price (INR)" value={pkgPrice} onChange={(e) => setPkgPrice(e.target.value)} className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white font-mono" />
            <input type="number" placeholder="Original Price (INR)" value={pkgOrigPrice} onChange={(e) => setPkgOrigPrice(e.target.value)} className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white font-mono" />
          </div>
          <input type="text" placeholder="Includes (comma-separated)" value={pkgIncludes} onChange={(e) => setPkgIncludes(e.target.value)} className="w-full rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
          <input type="text" placeholder="Short description" value={pkgDesc} onChange={(e) => setPkgDesc(e.target.value)} className="w-full rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
          <button type="submit" className="ios-btn-dark-pill !py-2 !px-4 text-xs font-bold">
            <Plus className="h-3.5 w-3.5 text-bronze" />
            <span>Create Package</span>
          </button>
        </form>
      </div>
    </div>
  );
};
