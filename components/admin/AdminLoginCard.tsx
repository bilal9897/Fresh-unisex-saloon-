'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Lock, ArrowLeft, AlertTriangle } from 'lucide-react';

interface AdminLoginCardProps {
  oauthConfigured: boolean;
  authError?: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  oauth_not_configured: 'Google OAuth credentials (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / SESSION_SECRET) are not configured in this environment yet.',
  unauthorized_email: 'Your Google account is not on the authorized Fresh Salon admin/staff allowlist.',
  unverified_email: 'Your Google account email must be verified to sign in.',
  invalid_state: 'Sign-in session expired or state mismatch. Please try again.',
  state_mismatch: 'OAuth security verification failed. Please retry sign-in.',
  db_unavailable: 'Cloudflare D1 database binding (DB) is not available.',
};

export const AdminLoginCard: React.FC<AdminLoginCardProps> = ({
  oauthConfigured,
  authError = '',
}) => {
  const friendlyError = authError ? ERROR_MESSAGES[authError] || `Authentication failed: ${authError}` : '';

  return (
    <main className="min-h-screen bg-[#0a0a0c] text-foreground flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-white/12 bg-[#131317] p-7 sm:p-9 shadow-[0_24px_80px_rgba(0,0,0,0.75)] space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Site</span>
          </Link>
          <span className="px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10 font-mono text-[10px] text-bronze uppercase">
            ADMIN ACCESS
          </span>
        </div>

        <div className="space-y-2">
          <div className="h-12 w-12 rounded-2xl bg-white/[0.05] border border-white/15 flex items-center justify-center text-bronze">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-archivo text-2xl text-white font-bold tracking-tight pt-1">
            Fresh Salon CMS
          </h1>
          <p className="font-sans text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Authorized administrators and staff only. No public registration is permitted.
          </p>
        </div>

        {friendlyError && (
          <div className="rounded-2xl border border-amber-500/35 bg-amber-950/25 p-3.5 flex items-start gap-2.5 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{friendlyError}</span>
          </div>
        )}

        {oauthConfigured ? (
          <a
            href="/api/auth/google/start?mode=login"
            className="w-full py-3.5 px-5 rounded-full bg-white text-black hover:bg-neutral-200 font-semibold text-sm flex items-center justify-center gap-2.5 transition-all shadow-lg"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            <span>Continue with Google</span>
          </a>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-2 text-xs text-muted-foreground">
            <p className="text-white font-semibold">Google OAuth Pending Configuration</p>
            <p>
              Set <code className="text-bronze">GOOGLE_CLIENT_ID</code>,{' '}
              <code className="text-bronze">GOOGLE_CLIENT_SECRET</code>, and{' '}
              <code className="text-bronze">SESSION_SECRET</code> in Cloudflare Worker secrets / `.env.local` to enable sign-in for{' '}
              <span className="text-white">freshsaloon9257@gmail.com</span>.
            </p>
          </div>
        )}

        <div className="pt-2 border-t border-white/10 flex items-center gap-2 text-[11px] font-mono text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-bronze shrink-0" />
          <span>Protected by PKCE OAuth 2.0, HttpOnly sessions &amp; RBAC</span>
        </div>
      </div>
    </main>
  );
};
