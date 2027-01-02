'use client';

import React, { useState } from 'react';
import { ListPagination } from './ListPagination';
import { Trash2, MessageCircle } from 'lucide-react';
import { BookingRecord, BookingStatus } from '@/lib/types';

interface BookingsManagerProps {
  csrfToken: string;
  bookings: BookingRecord[];
  whatsappNumber: string;
  onRefresh: () => Promise<void>;
}

export const BookingsManager: React.FC<BookingsManagerProps> = ({
  csrfToken,
  bookings,
  whatsappNumber,
  onRefresh,
}) => {
  const [filterStatus, setFilterStatus] = useState<'all' | BookingStatus>('all');

  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const visible = bookings.filter(b => (filterStatus === 'all' || b.status === filterStatus) && (b.customerName + ' ' + b.customerPhone + ' ' + b.serviceName).toLowerCase().includes(query.toLowerCase().trim()));
  const currentPage = Math.min(page, Math.max(0, Math.ceil(visible.length / 8) - 1));

  const updateStatus = async (id: string, status: BookingStatus) => {
    await fetch('/api/admin/bookings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({ id, status }),
    });
    await onRefresh();
  };

  const deleteBooking = async (id: string) => {
    if (!window.confirm('Delete this booking record?')) return;
    await fetch(`/api/admin/bookings?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    await onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => { setFilterStatus(st); setPage(0); }}
            className={`px-3 py-2 min-h-11 rounded-full text-xs capitalize cursor-pointer ${
              filterStatus === st ? 'bg-white text-black font-bold' : 'bg-white/5 text-neutral-300 border border-white/10'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#141417] p-5 space-y-3">
        <input type="search" aria-label="Search bookings" placeholder="Search name, phone or service" value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} className="w-full rounded-xl bg-black/40 border border-white/10 p-3 text-white text-sm" />
        <h2 className="font-archivo text-base text-white">Appointments ({visible.length})</h2>
        {visible.length === 0 ? (
          <p className="text-xs text-muted-foreground">No bookings in this view.</p>
        ) : (
          <div className="divide-y divide-white/5">
            {visible.slice(currentPage*8,currentPage*8+8).map((b) => {
              const waMsg = encodeURIComponent(
                `Hello ${b.customerName}, your appointment for ${b.serviceName} on ${b.preferredDate} at ${b.preferredTime} with Fresh Salon is ${b.status}.`
              );
              const digits = b.customerPhone.replace(/\D/g, '');
              const targetWa = digits.length >= 10 ? (digits.startsWith('91') ? digits : `91${digits}`) : whatsappNumber;

              return (
                <div key={b.id} className="py-3.5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-archivo text-sm text-white font-bold">{b.customerName}</span>
                      <span className="font-mono text-xs text-bronze">{b.customerPhone}</span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 uppercase">
                        {b.status}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-300">
                      {b.serviceName} • <span className="font-mono text-bronze">{b.preferredDate} at {b.preferredTime}</span>
                    </p>
                    {b.notes && <p className="text-xs text-muted-foreground">Notes: {b.notes}</p>}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={b.status}
                      onChange={(e) => void updateStatus(b.id, e.target.value as BookingStatus)}
                      className="rounded-xl bg-[#0e0e11] border border-white/15 px-2.5 py-1.5 text-xs font-mono text-white"
                    >
                      <option value="pending">pending</option>
                      <option value="confirmed">confirmed</option>
                      <option value="completed">completed</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                    <a
                      href={`https://wa.me/${targetWa}?text=${waMsg}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300"
                      title="Message client on WhatsApp"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                    </a>
                    <button type="button" onClick={() => void deleteBooking(b.id)} className="p-2 rounded-xl bg-red-950/30 text-red-300">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <ListPagination page={currentPage} count={visible.length} pageSize={8} onChange={setPage} />
      </div>
    </div>
  );
};
