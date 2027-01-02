'use client';
export function ListPagination({page, count, pageSize, onChange}: {page: number; count: number; pageSize: number; onChange: (page: number) => void}) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages === 1) return null;
  return <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs text-neutral-300">
    <button type="button" disabled={page <= 0} onClick={() => onChange(page-1)} className="min-h-11 rounded-lg bg-white/5 px-3 disabled:opacity-40">Previous</button>
    <span>Page {page+1} of {pages}</span>
    <button type="button" disabled={page >= pages-1} onClick={() => onChange(page+1)} className="min-h-11 rounded-lg bg-white/5 px-3 disabled:opacity-40">Next</button>
  </div>;
}
