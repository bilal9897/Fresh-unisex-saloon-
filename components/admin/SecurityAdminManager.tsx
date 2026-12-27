'use client';

import React, { useState } from 'react';
import { Download, ShieldCheck, Trash2, Upload, UserPlus, AlertTriangle } from 'lucide-react';
import { AdminPermission, AdminRole, AdminSession, AdminUserRecord } from '@/lib/types';

interface SecurityAdminManagerProps {
  csrfToken: string;
  currentUser: AdminSession;
  users: AdminUserRecord[];
  onRefresh: () => Promise<void>;
}

const ALL_PERMISSIONS: { key: AdminPermission; label: string }[] = [
  { key: 'manage_services', label: 'Services & Packages' },
  { key: 'manage_gallery', label: 'Gallery & Media' },
  { key: 'manage_offers', label: 'Offers & Banners' },
  { key: 'manage_bookings', label: 'Bookings' },
  { key: 'manage_settings', label: 'Business Settings' },
  { key: 'manage_seo', label: 'SEO & Redirects' },
  { key: 'manage_gbp', label: 'Google Business Profile' },
  { key: 'manage_users', label: 'Admin Allowlist & Roles' },
  { key: 'manage_backups', label: 'Backups & Restore' },
];

export const SecurityAdminManager: React.FC<SecurityAdminManagerProps> = ({
  csrfToken,
  currentUser,
  users,
  onRefresh,
}) => {
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<AdminRole>('staff');
  const [permissions, setPermissions] = useState<AdminPermission[]>([
    'manage_bookings',
    'manage_services',
    'manage_offers',
  ]);
  const [isActive, setIsActive] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');

  // Backup / Restore state
  const [restoreSnapshot, setRestoreSnapshot] = useState<Record<string, unknown> | null>(null);
  const [restoreFilename, setRestoreFilename] = useState('');
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [busyRestore, setBusyRestore] = useState(false);

  const isAdmin = currentUser.role === 'admin';

  const togglePermission = (perm: AdminPermission) => {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        displayName,
        role,
        permissions: role === 'admin' ? ALL_PERMISSIONS.map((p) => p.key) : permissions,
        isActive,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setStatusMsg(json.error || 'Could not update allowlist.');
      return;
    }
    setEmail('');
    setDisplayName('');
    setStatusMsg('Allowlist user saved and audit-logged.');
    await onRefresh();
  };

  const handleDeleteUser = async (targetEmail: string) => {
    if (!window.confirm(`Remove ${targetEmail} from admin allowlist? This immediately invalidates their access.`)) {
      return;
    }
    const res = await fetch(`/api/admin/users?email=${encodeURIComponent(targetEmail)}`, {
      method: 'DELETE',
      headers: { 'X-CSRF-Token': csrfToken },
    });
    const json = (await res.json()) as { error?: string };
    setStatusMsg(res.ok ? `Removed ${targetEmail}.` : json.error || 'Delete failed.');
    await onRefresh();
  };

  const handleDownloadBackup = async () => {
    setStatusMsg('Preparing sanitized CMS backup...');
    const res = await fetch('/api/admin/backup');
    if (!res.ok) {
      setStatusMsg('Failed to export backup.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fresh-salon-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Sanitized CMS backup downloaded (excludes secrets & OAuth tokens).');
  };

  const handleSelectRestoreFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { snapshot?: Record<string, unknown> } & Record<string, unknown>;
      const snap = parsed.snapshot && typeof parsed.snapshot === 'object' ? parsed.snapshot : parsed;
      setRestoreSnapshot(snap);
      setRestoreFilename(file.name);
      setConfirmRestore(false);
      setStatusMsg(`Loaded backup file "${file.name}". Review and confirm before restoring.`);
    } catch {
      setStatusMsg('Invalid JSON backup file.');
    }
  };

  const handleRestoreBackup = async () => {
    if (!restoreSnapshot || !confirmRestore) return;
    setBusyRestore(true);
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
        body: JSON.stringify({ confirmRestore: true, snapshot: restoreSnapshot }),
      });
      const json = (await res.json()) as { error?: string; restored?: string[] };
      if (!res.ok) throw new Error(json.error || 'Restore failed');
      setStatusMsg(`Restore completed cleanly (${(json.restored || []).join(', ')}).`);
      setRestoreSnapshot(null);
      setConfirmRestore(false);
      await onRefresh();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Restore failed');
    } finally {
      setBusyRestore(false);
    }
  };

  return (
    <div className="space-y-8">
      {statusMsg && (
        <div className="rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-neutral-200">
          {statusMsg}
        </div>
      )}

      {!isAdmin && (
        <div className="rounded-3xl border border-amber-400/20 bg-amber-500/10 p-6 text-sm text-amber-200">
          Signed in with <strong>staff</strong> role. Only <strong>admin</strong> accounts can manage allowlist users or run database backups/restores.
        </div>
      )}

      {/* Allowlist & RBAC */}
      <div className="rounded-3xl border border-white/10 bg-[#121114] p-6 space-y-6">
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <ShieldCheck className="w-5 h-5 text-emerald-300" />
          <div>
            <h2 className="text-lg font-medium text-white">Authorized Google Sign-In Allowlist &amp; RBAC</h2>
            <p className="text-xs text-neutral-400">
              No public registration exists. Only active allowlisted Google accounts can obtain an HTTP-only admin session.
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {users.map((u) => (
            <div
              key={u.email}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/40 px-4 py-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-white">{u.email}</span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-neutral-200">
                    {u.role}
                  </span>
                  {!u.isActive && (
                    <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[11px] text-red-200">
                      Disabled
                    </span>
                  )}
                </div>
                <p className="text-xs text-neutral-400 mt-0.5">
                  {u.displayName || 'Fresh Salon Team'} · Last login:{' '}
                  {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                </p>
              </div>
              {isAdmin && u.email !== currentUser.email && (
                <button
                  type="button"
                  onClick={() => handleDeleteUser(u.email)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-400/25 bg-red-500/10 px-3 py-1.5 text-xs text-red-200 hover:bg-red-500/20"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              )}
            </div>
          ))}
        </div>

        {isAdmin && (
          <form onSubmit={handleSaveUser} className="border-t border-white/10 pt-5 space-y-4">
            <h3 className="text-sm font-medium text-white flex items-center gap-2">
              <UserPlus className="w-4 h-4" /> Add or Update Authorized User
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="email"
                placeholder="staff@gmail.com"
                className="rounded-xl bg-black/50 border border-white/10 px-3.5 py-2.5 text-sm text-white"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <input
                placeholder="Display Name"
                className="rounded-xl bg-black/50 border border-white/10 px-3.5 py-2.5 text-sm text-white"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
              <select
                className="rounded-xl bg-black/50 border border-white/10 px-3.5 py-2.5 text-sm text-white"
                value={role}
                onChange={(e) => setRole(e.target.value === 'admin' ? 'admin' : 'staff')}
              >
                <option value="staff">Staff (Scoped Permissions)</option>
                <option value="admin">Admin (Full Access)</option>
              </select>
            </div>

            {role === 'staff' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                {ALL_PERMISSIONS.filter((p) => p.key !== 'manage_users' && p.key !== 'manage_backups').map(
                  (perm) => (
                    <label
                      key={perm.key}
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-neutral-300"
                    >
                      <input
                        type="checkbox"
                        checked={permissions.includes(perm.key)}
                        onChange={() => togglePermission(perm.key)}
                      />
                      {perm.label}
                    </label>
                  )
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center gap-2 text-xs text-neutral-300">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Account Active
              </label>
              <button
                type="submit"
                className="rounded-full bg-white text-black px-5 py-2 text-xs font-semibold hover:bg-neutral-200"
              >
                Save Allowlist Entry
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Sanitized Backup & Restore */}
      {isAdmin && (
        <div className="rounded-3xl border border-white/10 bg-[#121114] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <h2 className="text-lg font-medium text-white">Sanitized Database Backup &amp; Recovery</h2>
              <p className="text-xs text-neutral-400">
                Exports services, packages, offers, gallery, bookings, settings, SEO, and redirects. OAuth tokens and sessions are never exported.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-2 rounded-full bg-white text-black px-5 py-2 text-xs font-semibold hover:bg-neutral-200"
            >
              <Download className="w-3.5 h-3.5" /> Export Backup JSON
            </button>
          </div>

          <div className="space-y-4">
            <label className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-black/30 p-6 cursor-pointer hover:border-white/40 transition">
              <Upload className="w-5 h-5 text-neutral-400 mb-2" />
              <span className="text-xs text-neutral-300">
                {restoreFilename ? `Selected: ${restoreFilename}` : 'Upload a Fresh Salon CMS backup .json file to restore'}
              </span>
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleSelectRestoreFile(file);
                }}
              />
            </label>

            {restoreSnapshot && (
              <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 space-y-3">
                <div className="flex items-start gap-2 text-xs text-amber-200">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Restoring will update CMS tables included in <strong>{restoreFilename}</strong> inside D1 and revalidate public pages.
                  </span>
                </div>
                <label className="flex items-center gap-2 text-xs text-white">
                  <input
                    type="checkbox"
                    checked={confirmRestore}
                    onChange={(e) => setConfirmRestore(e.target.checked)}
                  />
                  I confirm I want to restore this snapshot to Fresh Salon CMS.
                </label>
                <button
                  type="button"
                  disabled={!confirmRestore || busyRestore}
                  onClick={handleRestoreBackup}
                  className="rounded-full bg-amber-400 text-black px-5 py-2 text-xs font-semibold disabled:opacity-40"
                >
                  {busyRestore ? 'Restoring...' : 'Confirm & Restore Snapshot'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
