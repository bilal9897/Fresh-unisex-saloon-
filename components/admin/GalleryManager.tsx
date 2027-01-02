'use client';

import React, { useState } from 'react';
import { ListPagination } from './ListPagination';
import { ArrowUp, ArrowDown, Upload, Trash2, Save } from 'lucide-react';
import { BeforeAfterRecord, GalleryRecord } from '@/lib/types';
import { optimizeImageForUpload } from '@/lib/client-image-optimize';

interface GalleryManagerProps {
  csrfToken: string;
  galleryItems: GalleryRecord[];
  beforeAfterPairs: BeforeAfterRecord[];
  r2Configured?: boolean;
  onRefresh: () => Promise<void>;
}

export const GalleryManager: React.FC<GalleryManagerProps> = ({
  csrfToken,
  galleryItems,
  beforeAfterPairs,
  r2Configured = false,
  onRefresh,
}) => {
  const [view, setView] = useState<'items' | 'add' | 'before'>('items');
  const [page, setPage] = useState(0);
  const currentPage = Math.min(page, Math.max(0, Math.ceil(galleryItems.length / 8) - 1));
  const [statusMsg, setStatusMsg] = useState('');
  const [savingGallery, setSavingGallery] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Haircuts');
  const [description, setDescription] = useState('');
  const [altText, setAltText] = useState('');
  const [mediaType, setMediaType] = useState<'photo' | 'video'>('photo');
  const [mediaUrl, setMediaUrl] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [r2Key, setR2Key] = useState('');
  const [mimeType, setMimeType] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [optimizeFormat, setOptimizeFormat] = useState<'image/webp' | 'image/avif'>('image/webp');

  // Before / After form
  const [baTitle, setBaTitle] = useState('');
  const [baCategory, setBaCategory] = useState('Hair Transformation');
  const [baBeforeUrl, setBaBeforeUrl] = useState('');
  const [baAfterUrl, setBaAfterUrl] = useState('');
  const [baBeforeAlt, setBaBeforeAlt] = useState('');
  const [baAfterAlt, setBaAfterAlt] = useState('');
  const [baBeforeKey, setBaBeforeKey] = useState('');
  const [baAfterKey, setBaAfterKey] = useState('');

  const uploadToR2 = async (
    rawFile: File,
    folder: string,
    onDone: (res: { mediaUrl: string; r2Key: string; mediaType: 'photo' | 'video'; mimeType: string; fileSize: number }) => void
  ) => {
    setStatusMsg('Validating & uploading to Cloudflare R2...');
    try {
      let uploadFile = rawFile;
      if (rawFile.type.startsWith('image/')) {
        const opt = await optimizeImageForUpload(rawFile, optimizeFormat, 1600, 0.84);
        uploadFile = opt.file;
      }
      const fd = new FormData();
      fd.append('file', uploadFile);
      fd.append('folder', folder);

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { 'X-CSRF-Token': csrfToken },
        body: fd,
      });
      const json = (await res.json()) as {
        mediaUrl?: string;
        r2Key?: string;
        mediaType?: 'photo' | 'video';
        mimeType?: string;
        fileSize?: number;
        error?: string;
      };
      if (!res.ok || !json.mediaUrl) throw new Error(json.error || 'Upload failed');

      onDone({
        mediaUrl: json.mediaUrl,
        r2Key: json.r2Key || '',
        mediaType: json.mediaType || 'photo',
        mimeType: json.mimeType || uploadFile.type,
        fileSize: json.fileSize || uploadFile.size,
      });
      setStatusMsg(`Uploaded to R2 (${Math.round((json.fileSize || 0) / 1024)} KB).`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const handleSaveGalleryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingGallery) return;
    const url = mediaUrl.trim();
    if (!/^(https:\/\/|\/(?!\/))/.test(url)) {
      setStatusMsg('Enter a direct HTTPS image/video URL or a local /images/ path.');
      return;
    }
    setSavingGallery(true);
    try {
    const res = await fetch('/api/admin/gallery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        kind: 'item',
        title,
        category,
        description,
        altText: altText || title,
        mediaType,
        mediaUrl: url,
        posterUrl: posterUrl.trim(),
        r2Key,
        mimeType,
        fileSize,
        sortOrder: galleryItems.length + 1,
        isPublished: true,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setStatusMsg(json.error || 'Failed to save gallery item');
      return;
    }
    setTitle('');
    setDescription('');
    setAltText('');
    setMediaUrl('');
    setPosterUrl('');
    setR2Key('');
    setMimeType('');
    setFileSize(0);
    setStatusMsg('Gallery item published.');
    setView('items');
    await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to save gallery item. Try again.');
    } finally {
      setSavingGallery(false);
    }
  };

  const handleSaveBeforeAfter = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/gallery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        kind: 'before_after',
        pairNumber: String(beforeAfterPairs.length + 1).padStart(2, '0'),
        title: baTitle,
        category: baCategory,
        beforeUrl: baBeforeUrl,
        afterUrl: baAfterUrl,
        beforeAlt: baBeforeAlt || `${baTitle} before`,
        afterAlt: baAfterAlt || `${baTitle} after`,
        beforeR2Key: baBeforeKey,
        afterR2Key: baAfterKey,
        sortOrder: beforeAfterPairs.length + 1,
        isPublished: true,
      }),
    });
    if (res.ok) {
      setBaTitle('');
      setBaBeforeUrl('');
      setBaAfterUrl('');
      setBaBeforeAlt('');
      setBaAfterAlt('');
      setStatusMsg('Before & After pair published.');
      await onRefresh();
    }
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= galleryItems.length) return;
    const copy = [...galleryItems];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    await fetch('/api/admin/gallery', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        kind: 'reorder',
        table: 'gallery_items',
        orderedIds: copy.map((i) => i.id),
      }),
    });
    await onRefresh();
  };

  const handleUpdateAlt = async (item: GalleryRecord, nextAlt: string) => {
    await fetch('/api/admin/gallery', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ ...item, kind: 'item', altText: nextAlt }),
    });
    setStatusMsg('Alt text updated.');
    await onRefresh();
  };

  const handleDelete = async (id: string, kind: 'item' | 'before_after') => {
    if (!window.confirm('Delete this media item from gallery and R2 storage?')) return;
    await fetch(`/api/admin/gallery?id=${encodeURIComponent(id)}&kind=${kind}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    await onRefresh();
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        {([['items','Gallery'],['add','+ Media'],['before','Before / After']] as const).map(([v,label]) => <button key={v} type="button" onClick={() => setView(v)} className={`rounded-xl border border-white/10 px-3 py-2.5 text-xs font-medium min-h-11 ${view === v ? 'bg-white text-black' : 'bg-white/5'}`}>{label}</button>)}
      </div>
      {view !== 'items' && !r2Configured && (
        <div className="rounded-xl border border-amber-400/30 bg-amber-950/20 px-4 py-3 text-xs text-amber-200 leading-relaxed">
          <strong>Media Uploads Paused:</strong> Cloudflare R2 (<code className="text-amber-100">FRESH_MEDIA</code>) is currently skipped to avoid billing activation. Existing studio images &amp; videos continue working normally, and you can still manage items via direct URLs/paths and edit alt text.
        </div>
      )}

      {statusMsg && (
        <div className="rounded-xl border border-bronze/40 bg-[#18181d] px-4 py-2.5 text-xs font-mono text-bronze">
          {statusMsg}
        </div>
      )}

      {/* Upload Photo or Video */}
      {view === 'add' && <form onSubmit={handleSaveGalleryItem} className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-archivo text-base text-white">Add Gallery Photo or Video</h2>
          {r2Configured && <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
            <span>Auto-optimize images as:</span>
            <select
              value={optimizeFormat}
              onChange={(e) => setOptimizeFormat(e.target.value as 'image/webp' | 'image/avif')}
              className="rounded-lg bg-[#0e0e11] border border-white/10 px-2 py-1 text-white"
            >
              <option value="image/webp">WebP</option>
              <option value="image/avif">AVIF</option>
            </select>
          </div>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input type="text" required placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
          <input type="text" placeholder="Category (e.g. Haircuts, Beard & Shave, Reels)" value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
          <select value={mediaType} onChange={(e) => setMediaType(e.target.value as 'photo' | 'video')} className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white">
            <option value="photo">Photo</option>
            <option value="video">Video Reel</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="text" placeholder="SEO Alt Text (important for accessibility & Google Images)" value={altText} onChange={(e) => setAltText(e.target.value)} className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
          <input type="text" placeholder="Short description" value={description} onChange={(e) => setDescription(e.target.value)} className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-white" htmlFor="gallery-media-url">{mediaType === 'photo' ? 'Image URL' : 'Video URL'}</label>
          <input id="gallery-media-url" type="text" inputMode="url" required maxLength={500} placeholder="https://example.com/photo.webp" value={mediaUrl} onChange={(e) => { setMediaUrl(e.target.value); setR2Key(''); setMimeType(''); setFileSize(0); }} className="w-full min-w-0 rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-3 text-sm text-white font-mono" />
          <p className="text-xs text-neutral-400">Paste a direct, public HTTPS image link or existing local image path. No R2 upload required.</p>
          {mediaType === 'photo' && /^(https:\/\/|\/(?!\/))/.test(mediaUrl.trim()) && (
            <img key={mediaUrl} src={mediaUrl.trim()} alt="Gallery image preview" className="w-full max-w-xs aspect-[4/3] rounded-xl bg-[#0e0e11] object-cover" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} />
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {r2Configured && <label
            className={`px-3.5 py-2 rounded-xl border border-white/15 text-xs font-mono inline-flex items-center gap-1.5 ${
              r2Configured
                ? 'bg-white/5 hover:bg-white/10 text-white cursor-pointer'
                : 'bg-white/[0.02] text-neutral-500 cursor-not-allowed opacity-50'
            }`}
          >
            <Upload className="h-3.5 w-3.5 text-bronze" />
            <span>{r2Configured ? 'Upload Media to R2' : 'Upload Disabled (R2 Pending)'}</span>
            <input
              type="file"
              disabled={!r2Configured}
              accept="image/webp,image/avif,image/jpeg,image/png,video/mp4,video/webm"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  void uploadToR2(f, 'gallery', (r) => {
                    setMediaUrl(r.mediaUrl);
                    setR2Key(r.r2Key);
                    setMediaType(r.mediaType);
                    setMimeType(r.mimeType);
                    setFileSize(r.fileSize);
                  });
                }
              }}
            />
          </label>}
          <button type="submit" disabled={savingGallery} className="ios-btn-dark-pill !py-2 !px-4 text-xs font-bold hover:border-bronze disabled:opacity-50">
            <Save className="h-3.5 w-3.5 text-bronze" />
            <span>{savingGallery ? 'Publishing…' : 'Publish Item'}</span>
          </button>
        </div>
      </form>}

      {/* Before / After Builder */}
      {view === 'before' && <form onSubmit={handleSaveBeforeAfter} className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-3">
        <h3 className="font-archivo text-sm text-white">Create Before &amp; After Comparison ({beforeAfterPairs.length})</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="text" required placeholder="Transformation Title" value={baTitle} onChange={(e) => setBaTitle(e.target.value)} className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
          <input type="text" placeholder="Category" value={baCategory} onChange={(e) => setBaCategory(e.target.value)} className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex gap-2">
            <input type="text" required placeholder="Before Image URL" value={baBeforeUrl} onChange={(e) => setBaBeforeUrl(e.target.value)} className="flex-1 rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
            <label className={`px-3 py-2 rounded-xl border border-white/15 text-xs font-mono ${r2Configured ? 'bg-white/5 cursor-pointer text-white' : 'bg-white/[0.02] text-neutral-500 cursor-not-allowed opacity-50'}`}>
              Upload
              <input type="file" disabled={!r2Configured} accept="image/*" className="hidden" onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadToR2(f, 'before-after', (r) => { setBaBeforeUrl(r.mediaUrl); setBaBeforeKey(r.r2Key); });
              }} />
            </label>
          </div>
          <div className="flex gap-2">
            <input type="text" required placeholder="After Image URL" value={baAfterUrl} onChange={(e) => setBaAfterUrl(e.target.value)} className="flex-1 rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
            <label className={`px-3 py-2 rounded-xl border border-white/15 text-xs font-mono ${r2Configured ? 'bg-white/5 cursor-pointer text-white' : 'bg-white/[0.02] text-neutral-500 cursor-not-allowed opacity-50'}`}>
              Upload
              <input type="file" disabled={!r2Configured} accept="image/*" className="hidden" onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadToR2(f, 'before-after', (r) => { setBaAfterUrl(r.mediaUrl); setBaAfterKey(r.r2Key); });
              }} />
            </label>
          </div>
        </div>
        <button type="submit" className="ios-btn-dark-pill !py-2 !px-4 text-xs font-bold">
          Publish Before &amp; After Pair
        </button>
      </form>}

      {/* Gallery Items Table */}
      {view === 'items' && <div className="rounded-2xl border border-white/10 bg-[#141417] p-3 sm:p-5 space-y-3">
        <h3 className="font-archivo text-base text-white">Gallery Items ({galleryItems.length})</h3>
        <div className="divide-y divide-white/5">
          {galleryItems.slice(currentPage*8, currentPage*8+8).map((item) => (
            <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-white/5 text-[10px] font-mono text-bronze uppercase">{item.mediaType}</span>
                  <span className="text-sm font-semibold text-white">{item.title}</span>
                  <span className="text-xs font-mono text-muted-foreground">({item.category})</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    defaultValue={item.altText}
                    onBlur={(e) => {
                      if (e.target.value !== item.altText) void handleUpdateAlt(item, e.target.value);
                    }}
                    placeholder="Alt text"
                    className="w-full max-w-md rounded-lg bg-[#0e0e11] border border-white/10 px-2.5 py-1 text-[11px] text-neutral-300"
                  />
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => void handleMove(galleryItems.findIndex(i => i.id === item.id), -1)} className="min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg bg-white/5"><ArrowUp className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => void handleMove(galleryItems.findIndex(i => i.id === item.id), 1)} className="min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg bg-white/5"><ArrowDown className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => void handleDelete(item.id, 'item')} className="min-h-10 min-w-10 inline-flex items-center justify-center rounded-lg bg-red-950/30 text-red-300"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
        <ListPagination page={currentPage} count={galleryItems.length} pageSize={8} onChange={setPage} />
      </div>}
    </div>
  );
};
