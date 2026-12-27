import { NextResponse } from 'next/server';
import { z } from 'zod';
import { logAudit, requireAdminApi } from '@/lib/auth';
import { getAllAdminGbpLogs, getSiteSettings } from '@/lib/db';
import { getEnvValue, getRuntimeEnv } from '@/lib/env';
import { fetchGbpStatusAndData, getValidGoogleAccessToken, recordGbpSyncLog } from '@/lib/google-apis';
import { sanitizeText } from '@/lib/security';

const GbpActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('set_sync_mode'),
    syncMode: z.enum(['website_only', 'gbp_only', 'both']),
  }),
  z.object({
    action: z.literal('sync_business_info'),
    syncMode: z.enum(['website_only', 'gbp_only', 'both']),
    confirmExternalChange: z.boolean(),
    title: z.string().min(2).max(120),
    phone: z.string().min(7).max(32),
    websiteUri: z.string().url(),
  }),
  z.object({
    action: z.literal('reply_review'),
    reviewName: z.string().min(5).max(300),
    comment: z.string().min(2).max(1500),
    confirmExternalChange: z.boolean(),
  }),
  z.object({
    action: z.literal('create_post'),
    summary: z.string().min(5).max(1500),
    callToActionType: z.enum(['BOOK', 'CALL', 'LEARN_MORE']).optional().default('BOOK'),
    actionUrl: z.string().url().optional(),
    confirmExternalChange: z.boolean(),
  }),
  z.object({
    action: z.literal('upload_photo'),
    sourceUrl: z.string().url(),
    category: z.enum(['COVER', 'PROFILE', 'INTERIOR', 'EXTERIOR', 'AT_WORK', 'ADDITIONAL']).default('ADDITIONAL'),
    confirmExternalChange: z.boolean(),
  }),
  z.object({
    action: z.literal('delete_photo'),
    mediaItemName: z.string().min(5).max(300),
    confirmExternalChange: z.boolean(),
  }),
]);

export async function GET(request: Request) {
  const auth = await requireAdminApi(request, 'manage_gbp');
  if ('error' in auth) return auth.error;

  const [status, logs, settings] = await Promise.all([
    fetchGbpStatusAndData(auth.db),
    getAllAdminGbpLogs(auth.db),
    getSiteSettings(),
  ]);

  return NextResponse.json({ status, logs, settings });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request, 'manage_gbp');
  if ('error' in auth) return auth.error;
  const { db, session } = auth;

  const body = await request.json().catch(() => null);
  const parsed = GbpActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid GBP action' }, { status: 400 });
  }
  const payload = parsed.data;

  if (payload.action === 'set_sync_mode') {
    await db
      .prepare(`UPDATE gbp_connections SET sync_mode = ?, updated_at = datetime('now') WHERE id = 'default'`)
      .bind(payload.syncMode)
      .run();
    await logAudit(db, session, 'gbp_sync_mode', 'gbp_connections', 'default', { syncMode: payload.syncMode }, request);
    return NextResponse.json({ ok: true, syncMode: payload.syncMode });
  }

  // Never automatically mutate or delete data on Google without explicit confirmation flag
  if (!payload.confirmExternalChange) {
    return NextResponse.json(
      { error: 'Explicit user confirmation (confirmExternalChange: true) is required before external Google Business Profile updates.' },
      { status: 400 }
    );
  }

  if (payload.action === 'sync_business_info' && payload.syncMode === 'website_only') {
    await db
      .prepare(`UPDATE site_settings SET brand_name = ?, phone = ?, updated_at = datetime('now') WHERE id = 'default'`)
      .bind(sanitizeText(payload.title, 120), sanitizeText(payload.phone, 32))
      .run();
    await recordGbpSyncLog(db, {
      action: 'sync_business_info',
      targetType: 'site_settings',
      targetId: 'default',
      syncMode: 'website_only',
      status: 'success',
      requestSummary: JSON.stringify({ title: payload.title, phone: payload.phone }),
      responseSummary: 'Updated website D1 settings only; Google Business Profile untouched.',
      actorEmail: session.email,
    });
    return NextResponse.json({ ok: true, syncMode: 'website_only' });
  }

  const env = await getRuntimeEnv();
  const accountId = getEnvValue(env, 'GBP_ACCOUNT_ID');
  const locationId = getEnvValue(env, 'GBP_LOCATION_ID');
  const { token, error } = await getValidGoogleAccessToken(db);

  if (!accountId || !locationId || !token || !token.scopes.includes('business.manage')) {
    const reason =
      !accountId || !locationId
        ? 'GBP_ACCOUNT_ID or GBP_LOCATION_ID is not configured.'
        : error || 'Missing approved business.manage OAuth token.';

    await recordGbpSyncLog(db, {
      action: payload.action,
      targetType: 'google_business_profile',
      syncMode: 'gbp_api',
      status: 'blocked',
      requestSummary: JSON.stringify(payload).slice(0, 400),
      errorMessage: reason,
      actorEmail: session.email,
    });

    return NextResponse.json(
      {
        ok: false,
        connected: false,
        error: reason,
      },
      { status: 503 }
    );
  }

  const accountLocation = `accounts/${accountId}/locations/${locationId}`;

  try {
    if (payload.action === 'sync_business_info') {
      if (payload.syncMode === 'both') {
        await db
          .prepare(`UPDATE site_settings SET brand_name = ?, phone = ?, updated_at = datetime('now') WHERE id = 'default'`)
          .bind(sanitizeText(payload.title, 120), sanitizeText(payload.phone, 32))
          .run();
      }
      const gbpRes = await fetch(
        `https://mybusinessbusinessinformation.googleapis.com/v1/locations/${locationId}?updateMask=title,phoneNumbers,websiteUri`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: payload.title,
            phoneNumbers: { primaryPhone: payload.phone },
            websiteUri: payload.websiteUri,
          }),
        }
      );
      const resText = await gbpRes.text();
      await recordGbpSyncLog(db, {
        action: 'sync_business_info',
        targetType: 'location',
        targetId: locationId,
        syncMode: payload.syncMode,
        status: gbpRes.ok ? 'success' : 'error',
        requestSummary: JSON.stringify({ title: payload.title, phone: payload.phone }),
        responseSummary: gbpRes.ok ? resText.slice(0, 400) : '',
        errorMessage: gbpRes.ok ? '' : `HTTP ${gbpRes.status}: ${resText.slice(0, 300)}`,
        actorEmail: session.email,
      });
      if (!gbpRes.ok) {
        return NextResponse.json({ ok: false, error: `GBP API error (${gbpRes.status})` }, { status: gbpRes.status });
      }
      return NextResponse.json({ ok: true });
    }

    if (payload.action === 'reply_review') {
      const gbpRes = await fetch(`https://mybusiness.googleapis.com/v4/${payload.reviewName}/reply`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token.accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ comment: sanitizeText(payload.comment, 1500) }),
      });
      const resText = await gbpRes.text();
      await recordGbpSyncLog(db, {
        action: 'reply_review',
        targetType: 'review',
        targetId: payload.reviewName,
        syncMode: 'gbp_only',
        status: gbpRes.ok ? 'success' : 'error',
        responseSummary: gbpRes.ok ? resText.slice(0, 400) : '',
        errorMessage: gbpRes.ok ? '' : `HTTP ${gbpRes.status}: ${resText.slice(0, 300)}`,
        actorEmail: session.email,
      });
      if (!gbpRes.ok) {
        return NextResponse.json({ ok: false, error: `GBP review reply failed (${gbpRes.status})` }, { status: gbpRes.status });
      }
      return NextResponse.json({ ok: true });
    }

    if (payload.action === 'create_post') {
      const gbpRes = await fetch(`https://mybusiness.googleapis.com/v4/${accountLocation}/localPosts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token.accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          languageCode: 'en-IN',
          summary: sanitizeText(payload.summary, 1500),
          topicType: 'STANDARD',
          ...(payload.actionUrl
            ? {
                callToAction: {
                  actionType: payload.callToActionType,
                  url: payload.actionUrl,
                },
              }
            : {}),
        }),
      });
      const resText = await gbpRes.text();
      await recordGbpSyncLog(db, {
        action: 'create_post',
        targetType: 'localPost',
        syncMode: 'gbp_only',
        status: gbpRes.ok ? 'success' : 'error',
        responseSummary: gbpRes.ok ? resText.slice(0, 400) : '',
        errorMessage: gbpRes.ok ? '' : `HTTP ${gbpRes.status}: ${resText.slice(0, 300)}`,
        actorEmail: session.email,
      });
      if (!gbpRes.ok) {
        return NextResponse.json({ ok: false, error: `GBP post failed (${gbpRes.status})` }, { status: gbpRes.status });
      }
      return NextResponse.json({ ok: true });
    }

    if (payload.action === 'upload_photo') {
      const gbpRes = await fetch(`https://mybusiness.googleapis.com/v4/${accountLocation}/media`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token.accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mediaFormat: 'PHOTO',
          locationAssociation: { category: payload.category },
          sourceUrl: payload.sourceUrl,
        }),
      });
      const resText = await gbpRes.text();
      await recordGbpSyncLog(db, {
        action: 'upload_photo',
        targetType: 'media',
        syncMode: 'gbp_only',
        status: gbpRes.ok ? 'success' : 'error',
        responseSummary: gbpRes.ok ? resText.slice(0, 400) : '',
        errorMessage: gbpRes.ok ? '' : `HTTP ${gbpRes.status}: ${resText.slice(0, 300)}`,
        actorEmail: session.email,
      });
      if (!gbpRes.ok) {
        return NextResponse.json({ ok: false, error: `GBP photo upload failed (${gbpRes.status})` }, { status: gbpRes.status });
      }
      return NextResponse.json({ ok: true });
    }

    if (payload.action === 'delete_photo') {
      const gbpRes = await fetch(`https://mybusiness.googleapis.com/v4/${payload.mediaItemName}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token.accessToken}` },
      });
      const resText = await gbpRes.text();
      await recordGbpSyncLog(db, {
        action: 'delete_photo',
        targetType: 'media',
        targetId: payload.mediaItemName,
        syncMode: 'gbp_only',
        status: gbpRes.ok ? 'success' : 'error',
        errorMessage: gbpRes.ok ? '' : `HTTP ${gbpRes.status}: ${resText.slice(0, 300)}`,
        actorEmail: session.email,
      });
      if (!gbpRes.ok) {
        return NextResponse.json({ ok: false, error: `GBP photo delete failed (${gbpRes.status})` }, { status: gbpRes.status });
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Unhandled action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'GBP request failed' },
      { status: 500 }
    );
  }
}
