'use client';
import { useState } from 'react';
import type { ActivityDay } from '@/lib/admin-analytics';

type Metric = 'views' | 'contacts' | 'bookings';
const metrics: {key: Metric; label: string; color: string}[] = [
  {key: 'views', label: 'Page views', color: '#d4e2f0'},
  {key: 'contacts', label: 'Contact clicks', color: '#9dd6be'},
  {key: 'bookings', label: 'Bookings', color: '#e2cba6'},
];
const formatDay = (day: string) => new Date(day + 'T00:00:00Z').toLocaleDateString('en-IN', {day: 'numeric', month: 'short', timeZone: 'UTC'});
const count = (day: ActivityDay, metric: Metric) => metric === 'views' ? day.pageViews : metric === 'contacts' ? day.whatsapp + day.calls + day.directions : day.bookings;

export function ActivityChart({ activity }: {activity: ActivityDay[]}) {
  const [metric, setMetric] = useState<Metric>('views');
  const [selected, setSelected] = useState<number | null>(null);
  const step = Math.max(1, Math.ceil(activity.length / 14));
  const bars = Array.from({length: Math.ceil(activity.length / step)}, (_, i) => {
    const group = activity.slice(i * step, (i + 1) * step);
    return {start: group[0].date, end: group[group.length - 1].date, value: group.reduce((s, d) => s + count(d, metric), 0)};
  });
  const total = bars.reduce((s, bar) => s + bar.value, 0);
  const max = Math.max(1, ...bars.map(bar => bar.value));
  const scale = max <= 5 ? 5 : Math.ceil(max / 5) * 5;
  const current = metrics.find(m => m.key === metric)!;
  const currentBar = selected == null ? null : bars[selected];
  return (
    <section className="rounded-[22px] bg-[#151518] border border-white/10 p-4 min-w-0">
      <div className="flex items-start justify-between gap-2">
        <div><h2 className="text-sm font-semibold text-white">Website activity</h2><p className="text-xs text-neutral-400 mt-1">India time · recorded website activity</p></div>
        <div className="text-right shrink-0"><p className="text-xl text-white font-semibold tabular-nums">{total.toLocaleString('en-IN')}</p><p className="text-[11px] text-neutral-400">{current.label}</p></div>
      </div>
      <div className="grid grid-cols-3 gap-1 bg-black/25 p-1 rounded-xl mt-4">
        {metrics.map(m => <button key={m.key} type="button" aria-pressed={metric === m.key} onClick={() => {setMetric(m.key);setSelected(null);}} className={`min-h-10 rounded-lg text-[11px] sm:text-xs font-medium ${metric === m.key ? 'bg-white/15 text-white' : 'text-neutral-400'}`}>{m.label}</button>)}
      </div>
      {bars.length > 0 && <>
        <div className="mt-4 flex gap-2 h-36" aria-label={current.label + ' by date'}>
          <div aria-hidden="true" className="flex flex-col justify-between text-[10px] text-neutral-500 tabular-nums text-right pb-1"><span>{scale}</span><span>{Math.round(scale / 2)}</span><span>0</span></div>
          <div className="relative isolate flex-1 min-w-0 flex gap-1 items-end px-0.5">
            <div aria-hidden="true" className="absolute inset-0 -z-10 flex flex-col justify-between"><div className="border-t border-white/10"/><div className="border-t border-dashed border-white/10"/><div className="border-t border-white/10"/></div>
            {bars.map((bar, i) => <button type="button" key={bar.start} onClick={() => setSelected(i)} aria-label={`${formatDay(bar.start)}${bar.start !== bar.end ? ' to ' + formatDay(bar.end) : ''}: ${bar.value} ${current.label}`} aria-pressed={selected === i} title={String(bar.value)} className="group h-full min-w-0 flex-1 flex items-end justify-center rounded-t-md focus-visible:outline-white focus-visible:outline">
              <span className="w-full max-w-10 rounded-t-[4px]" style={{height: bar.value ? `${bar.value / scale * 100}%` : '2px', backgroundColor: current.color, opacity: bar.value === 0 ? .20 : selected === null || selected === i ? 1 : .43}}/>
            </button>)}
          </div>
        </div>
        <div className="flex justify-between text-[10px] text-neutral-500 mt-2 ms-6"><span>{formatDay(bars[0].start)}</span><span>{formatDay(bars[bars.length-1].end)}</span></div>
      </>}
      <p className="mt-3 text-xs text-neutral-400 min-h-4" aria-live="polite">{currentBar ? `${formatDay(currentBar.start)}${currentBar.start !== currentBar.end ? ' – ' + formatDay(currentBar.end) : ''}: ${currentBar.value.toLocaleString('en-IN')} ${current.label.toLowerCase()}` : total ? 'Tap a bar to see its count.' : 'No recorded activity for this period.'}</p>
    </section>
  );
}
