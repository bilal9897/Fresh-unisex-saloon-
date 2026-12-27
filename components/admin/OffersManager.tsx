'use client';

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { OfferRecord } from '@/lib/types';

interface OffersManagerProps {
  csrfToken: string;
  offers: OfferRecord[];
  onRefresh: () => Promise<void>;
}

export const OffersManager: React.FC<OffersManagerProps> = ({
  csrfToken,
  offers,
  onRefresh,
}) => {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [discountText, setDiscountText] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [showBanner, setShowBanner] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/offers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        title,
        subtitle,
        discountText,
        promoCode,
        originalPriceInr: originalPrice ? Number(originalPrice) : null,
        offerPriceInr: offerPrice ? Number(offerPrice) : null,
        startsAt: startsAt || null,
        expiresAt: expiresAt || null,
        showHomepageBanner: showBanner,
        isPublished: true,
      }),
    });
    if (res.ok) {
      setTitle('');
      setSubtitle('');
      setDiscountText('');
      setPromoCode('');
      setOriginalPrice('');
      setOfferPrice('');
      setStartsAt('');
      setExpiresAt('');
      setStatusMsg('Offer saved.');
      await onRefresh();
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this promotional offer?')) return;
    await fetch(`/api/admin/offers?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    await onRefresh();
  };

  const getStatusBadge = (o: OfferRecord) => {
    const now = Date.now();
    if (!o.isPublished) return 'Draft';
    if (o.startsAt && Date.parse(o.startsAt) > now) return 'Scheduled';
    if (o.expiresAt && Date.parse(o.expiresAt) < now) return 'Expired (Hidden)';
    return 'Active';
  };

  return (
    <div className="space-y-6">
      {statusMsg && <div className="rounded-xl border border-bronze/40 bg-[#18181d] px-4 py-2 text-xs font-mono text-bronze">{statusMsg}</div>}

      <form onSubmit={handleCreateOffer} className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-3">
        <h2 className="font-archivo text-base text-white">Create Promotional Offer</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="text" required placeholder="Offer title" value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
          <input type="text" placeholder="Discount badge (e.g. 20% OFF)" value={discountText} onChange={(e) => setDiscountText(e.target.value)} className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
        </div>
        <input type="text" placeholder="Subtitle / Offer details" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="w-full rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input type="text" placeholder="Promo code (optional)" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white font-mono" />
          <input type="number" placeholder="Offer price (INR)" value={offerPrice} onChange={(e) => setOfferPrice(e.target.value)} className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white font-mono" />
          <input type="number" placeholder="Original price (INR)" value={originalPrice} onChange={(e) => setOriginalPrice(e.target.value)} className="rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white font-mono" />
          <label className="inline-flex items-center gap-2 text-xs text-neutral-300 px-2">
            <input type="checkbox" checked={showBanner} onChange={(e) => setShowBanner(e.target.checked)} />
            Show on Homepage
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="text-[11px] font-mono text-muted-foreground space-y-1">
            <span>Start Date/Time (optional)</span>
            <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="[color-scheme:dark] w-full rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
          </label>
          <label className="text-[11px] font-mono text-muted-foreground space-y-1">
            <span>Expiration Date/Time (auto-hides after expiry)</span>
            <input type="datetime-local" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className="[color-scheme:dark] w-full rounded-xl bg-[#0e0e11] border border-white/10 px-3 py-2 text-xs text-white" />
          </label>
        </div>
        <button type="submit" className="ios-btn-dark-pill !py-2 !px-4 text-xs font-bold">
          <Plus className="h-3.5 w-3.5 text-bronze" />
          <span>Publish Offer</span>
        </button>
      </form>

      <div className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-3">
        <h3 className="font-archivo text-base text-white">All Offers ({offers.length})</h3>
        {offers.length === 0 ? (
          <p className="text-xs text-muted-foreground">No offers created yet.</p>
        ) : (
          <div className="divide-y divide-white/5">
            {offers.map((o) => (
              <div key={o.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">{o.title}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-bronze">
                      {getStatusBadge(o)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{o.subtitle}</p>
                </div>
                <button type="button" onClick={() => void handleDelete(o.id)} className="p-1.5 rounded-lg bg-red-950/30 text-red-300">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
