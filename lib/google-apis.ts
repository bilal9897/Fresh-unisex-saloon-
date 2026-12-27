import { getEnvValue, getRuntimeEnv } from './env';
import { decryptSecret, encryptSecret, generateId } from './security';

const GOOGLE_INTEGRATION_PROVIDER = 'google_integrations';

export interface StoredGoogleToken {
  accountEmail: string;
  accessToken: string;
  refreshToken: string;
  scopes: string;
  expiresAt: string;
}

export async function getIntegrationEncryptionKey(): Promise<string> {
  const env = await getRuntimeEnv();
  const explicit = getEnvValue(env, 'OAUTH_ENCRYPTION_KEY');
  if (explicit) return explicit;
  const fallback = getEnvValue(env, 'SESSION_SECRET');
  if (fallback) return fallback;
  if (process.env.NODE_ENV !== 'production') {
    return 'fresh-salon-local-dev-oauth-encryption-key';
  }
  return '';
}

export async function saveGoogleIntegrationTokens(
  db: D1Database,
  params: {
    accountEmail: string;
    accessToken: string;
    refreshToken?: string;
    scopes: string;
    expiresInSeconds: number;
  }
): Promise<boolean> {
  const key = await getIntegrationEncryptionKey();
  if (!key) return false;

  const existing = await db
    .prepare('SELECT refresh_token_enc FROM oauth_tokens WHERE provider = ?')
    .bind(GOOGLE_INTEGRATION_PROVIDER)
    .first<{ refresh_token_enc: string }>();

  const accessEnc = await encryptSecret(params.accessToken, key);
  const refreshEnc = params.refreshToken
    ? await encryptSecret(params.refreshToken, key)
    : existing?.refresh_token_enc || '';
  const expiresAt = new Date(Date.now() + Math.max(60, params.expiresInSeconds - 60) * 1000).toISOString();

  await db
    .prepare(
      `INSERT INTO oauth_tokens (provider, account_email, access_token_enc, refresh_token_enc, scopes, expires_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(provider) DO UPDATE SET
         account_email = excluded.account_email,
         access_token_enc = excluded.access_token_enc,
         refresh_token_enc = CASE WHEN excluded.refresh_token_enc != '' THEN excluded.refresh_token_enc ELSE oauth_tokens.refresh_token_enc END,
         scopes = excluded.scopes,
         expires_at = excluded.expires_at,
         updated_at = datetime('now')`
    )
    .bind(GOOGLE_INTEGRATION_PROVIDER, params.accountEmail, accessEnc, refreshEnc, params.scopes, expiresAt)
    .run();

  return true;
}

export async function getValidGoogleAccessToken(
  db: D1Database
): Promise<{ token: StoredGoogleToken | null; error?: string }> {
  const key = await getIntegrationEncryptionKey();
  if (!key) return { token: null, error: 'OAUTH_ENCRYPTION_KEY / SESSION_SECRET is not configured.' };

  const row = await db
    .prepare('SELECT * FROM oauth_tokens WHERE provider = ?')
    .bind(GOOGLE_INTEGRATION_PROVIDER)
    .first<{
      account_email: string;
      access_token_enc: string;
      refresh_token_enc: string;
      scopes: string;
      expires_at: string;
    }>();

  if (!row || (!row.access_token_enc && !row.refresh_token_enc)) {
    return { token: null, error: 'Google integrations OAuth not connected yet.' };
  }

  const accessToken = await decryptSecret(row.access_token_enc, key);
  const refreshToken = await decryptSecret(row.refresh_token_enc, key);
  const expMs = row.expires_at ? Date.parse(row.expires_at) : 0;

  if (accessToken && expMs > Date.now()) {
    return {
      token: {
        accountEmail: row.account_email,
        accessToken,
        refreshToken,
        scopes: row.scopes,
        expiresAt: row.expires_at,
      },
    };
  }

  if (!refreshToken) {
    return { token: null, error: 'OAuth access token expired and no refresh token is stored.' };
  }

  const env = await getRuntimeEnv();
  const clientId = getEnvValue(env, 'GOOGLE_CLIENT_ID');
  const clientSecret = getEnvValue(env, 'GOOGLE_CLIENT_SECRET');
  if (!clientId || !clientSecret) {
    return { token: null, error: 'GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET is missing.' };
  }

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    return { token: null, error: `Failed to refresh Google OAuth token (${res.status}): ${errText.slice(0, 200)}` };
  }

  const json = (await res.json()) as { access_token?: string; expires_in?: number; scope?: string };
  if (!json.access_token) {
    return { token: null, error: 'Refresh response did not include an access token.' };
  }

  await saveGoogleIntegrationTokens(db, {
    accountEmail: row.account_email,
    accessToken: json.access_token,
    scopes: json.scope || row.scopes,
    expiresInSeconds: json.expires_in ?? 3600,
  });

  return {
    token: {
      accountEmail: row.account_email,
      accessToken: json.access_token,
      refreshToken,
      scopes: json.scope || row.scopes,
      expiresAt: new Date(Date.now() + (json.expires_in ?? 3600) * 1000).toISOString(),
    },
  };
}

export async function fetchGa4Report(
  db: D1Database,
  dateRangeDays = 28
): Promise<{
  connected: boolean;
  reason?: string;
  totals?: { activeUsers: number; sessions: number; pageViews: number; keyEvents: number };
  topPages?: { path: string; views: number; users: number }[];
  events?: { name: string; count: number }[];
}> {
  const env = await getRuntimeEnv();
  const propertyId = getEnvValue(env, 'GA4_PROPERTY_ID');
  if (!propertyId) {
    return { connected: false, reason: 'GA4_PROPERTY_ID environment variable is not configured.' };
  }

  const { token, error } = await getValidGoogleAccessToken(db);
  if (!token) {
    return { connected: false, reason: error || 'Google Analytics OAuth token not connected.' };
  }

  if (!token.scopes.includes('analytics.readonly')) {
    return {
      connected: false,
      reason: 'Connected Google token does not include analytics.readonly scope.',
    };
  }

  const startDate = `${Math.max(1, Math.min(365, dateRangeDays))}daysAgo`;

  try {
    const [summaryRes, pagesRes, eventsRes] = await Promise.all([
      fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:runReport`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          dateRanges: [{ startDate, endDate: 'today' }],
          metrics: [
            { name: 'activeUsers' },
            { name: 'sessions' },
            { name: 'screenPageViews' },
            { name: 'keyEvents' },
          ],
        }),
      }),
      fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:runReport`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          dateRanges: [{ startDate, endDate: 'today' }],
          dimensions: [{ name: 'pagePath' }],
          metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }],
          orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
          limit: 10,
        }),
      }),
      fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:runReport`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          dateRanges: [{ startDate, endDate: 'today' }],
          dimensions: [{ name: 'eventName' }],
          metrics: [{ name: 'eventCount' }],
          orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }],
          limit: 15,
        }),
      }),
    ]);

    if (!summaryRes.ok) {
      const errText = await summaryRes.text();
      return {
        connected: false,
        reason: `GA4 Data API returned ${summaryRes.status}: ${errText.slice(0, 220)}`,
      };
    }

    const summaryJson = (await summaryRes.json()) as {
      rows?: { metricValues?: { value?: string }[] }[];
    };
    const mv = summaryJson.rows?.[0]?.metricValues ?? [];
    const pagesJson = pagesRes.ok
      ? ((await pagesRes.json()) as {
          rows?: { dimensionValues?: { value?: string }[]; metricValues?: { value?: string }[] }[];
        })
      : { rows: [] };
    const eventsJson = eventsRes.ok
      ? ((await eventsRes.json()) as {
          rows?: { dimensionValues?: { value?: string }[]; metricValues?: { value?: string }[] }[];
        })
      : { rows: [] };

    return {
      connected: true,
      totals: {
        activeUsers: Number(mv[0]?.value ?? 0),
        sessions: Number(mv[1]?.value ?? 0),
        pageViews: Number(mv[2]?.value ?? 0),
        keyEvents: Number(mv[3]?.value ?? 0),
      },
      topPages: (pagesJson.rows ?? []).map((r) => ({
        path: r.dimensionValues?.[0]?.value || '/',
        views: Number(r.metricValues?.[0]?.value ?? 0),
        users: Number(r.metricValues?.[1]?.value ?? 0),
      })),
      events: (eventsJson.rows ?? []).map((r) => ({
        name: r.dimensionValues?.[0]?.value || 'unknown',
        count: Number(r.metricValues?.[0]?.value ?? 0),
      })),
    };
  } catch (err) {
    return {
      connected: false,
      reason: err instanceof Error ? err.message : 'Failed to query GA4 Data API.',
    };
  }
}

export async function fetchSearchConsoleReport(
  db: D1Database,
  dateRangeDays = 28
): Promise<{
  connected: boolean;
  reason?: string;
  totals?: { clicks: number; impressions: number; ctr: number; position: number };
  topPages?: { page: string; clicks: number; impressions: number; ctr: number; position: number }[];
  topQueries?: { query: string; clicks: number; impressions: number; ctr: number; position: number }[];
}> {
  const env = await getRuntimeEnv();
  const siteUrl = getEnvValue(env, 'GSC_SITE_URL');
  if (!siteUrl) {
    return { connected: false, reason: 'GSC_SITE_URL environment variable is not configured.' };
  }

  const { token, error } = await getValidGoogleAccessToken(db);
  if (!token) {
    return { connected: false, reason: error || 'Google Search Console OAuth token not connected.' };
  }

  if (!token.scopes.includes('webmasters.readonly')) {
    return {
      connected: false,
      reason: 'Connected Google token does not include webmasters.readonly scope.',
    };
  }

  const endDate = new Date().toISOString().slice(0, 10);
  const startDate = new Date(Date.now() - Math.max(1, Math.min(365, dateRangeDays)) * 86400000)
    .toISOString()
    .slice(0, 10);

  const apiBase = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`;

  try {
    const [totalsRes, pagesRes, queriesRes] = await Promise.all([
      fetch(apiBase, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token.accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ startDate, endDate }),
      }),
      fetch(apiBase, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token.accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ startDate, endDate, dimensions: ['page'], rowLimit: 10 }),
      }),
      fetch(apiBase, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token.accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ startDate, endDate, dimensions: ['query'], rowLimit: 10 }),
      }),
    ]);

    if (!totalsRes.ok) {
      const errText = await totalsRes.text();
      return {
        connected: false,
        reason: `Search Console API returned ${totalsRes.status}: ${errText.slice(0, 220)}`,
      };
    }

    type GscRow = { keys?: string[]; clicks?: number; impressions?: number; ctr?: number; position?: number };
    const totalsJson = (await totalsRes.json()) as { rows?: GscRow[] };
    const pagesJson = pagesRes.ok ? ((await pagesRes.json()) as { rows?: GscRow[] }) : { rows: [] };
    const queriesJson = queriesRes.ok ? ((await queriesRes.json()) as { rows?: GscRow[] }) : { rows: [] };

    const t = totalsJson.rows?.[0];
    return {
      connected: true,
      totals: {
        clicks: Number(t?.clicks ?? 0),
        impressions: Number(t?.impressions ?? 0),
        ctr: Number(t?.ctr ?? 0),
        position: Number(t?.position ?? 0),
      },
      topPages: (pagesJson.rows ?? []).map((r) => ({
        page: r.keys?.[0] || '/',
        clicks: Number(r.clicks ?? 0),
        impressions: Number(r.impressions ?? 0),
        ctr: Number(r.ctr ?? 0),
        position: Number(r.position ?? 0),
      })),
      topQueries: (queriesJson.rows ?? []).map((r) => ({
        query: r.keys?.[0] || '',
        clicks: Number(r.clicks ?? 0),
        impressions: Number(r.impressions ?? 0),
        ctr: Number(r.ctr ?? 0),
        position: Number(r.position ?? 0),
      })),
    };
  } catch (err) {
    return {
      connected: false,
      reason: err instanceof Error ? err.message : 'Failed to query Google Search Console API.',
    };
  }
}

export async function recordGbpSyncLog(
  db: D1Database,
  entry: {
    action: string;
    targetType: string;
    targetId?: string;
    syncMode: string;
    status: string;
    requestSummary?: string;
    responseSummary?: string;
    errorMessage?: string;
    actorEmail: string;
  }
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO gbp_sync_logs (id, action, target_type, target_id, sync_mode, status, request_summary, response_summary, error_message, actor_email, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
    )
    .bind(
      generateId('gbp'),
      entry.action,
      entry.targetType,
      entry.targetId ?? '',
      entry.syncMode,
      entry.status,
      (entry.requestSummary ?? '').slice(0, 1000),
      (entry.responseSummary ?? '').slice(0, 1000),
      (entry.errorMessage ?? '').slice(0, 1000),
      entry.actorEmail
    )
    .run();
}

export async function fetchGbpStatusAndData(db: D1Database) {
  const env = await getRuntimeEnv();
  const accountId = getEnvValue(env, 'GBP_ACCOUNT_ID');
  const locationId = getEnvValue(env, 'GBP_LOCATION_ID');
  const clientId = getEnvValue(env, 'GOOGLE_CLIENT_ID');

  const conn = await db
    .prepare(`SELECT * FROM gbp_connections WHERE id = 'default'`)
    .first<Record<string, unknown>>();

  const { token, error } = await getValidGoogleAccessToken(db);
  const hasGbpScope = Boolean(token?.scopes.includes('business.manage'));

  if (!clientId || !token || !hasGbpScope || !accountId || !locationId) {
    const missing: string[] = [];
    if (!clientId) missing.push('GOOGLE_CLIENT_ID');
    if (!accountId || !locationId) missing.push('GBP_ACCOUNT_ID / GBP_LOCATION_ID');
    if (!token) missing.push(error || 'Google OAuth connection');
    else if (!hasGbpScope) missing.push('business.manage OAuth approval');

    return {
      connected: false,
      apiApprovalRequired: true,
      connectionStatus: conn ? String(conn.connection_status) : 'disconnected',
      syncMode: conn ? String(conn.sync_mode) : 'website_only',
      reason: `Google Business Profile API unavailable (${missing.join(', ')}). Website CMS continues operating independently.`,
      location: null,
      reviews: [] as unknown[],
      posts: [] as unknown[],
      performance: null,
    };
  }

  const locationResource = `locations/${locationId}`;
  const accountLocationResource = `accounts/${accountId}/locations/${locationId}`;

  try {
    const [locRes, reviewsRes, postsRes] = await Promise.all([
      fetch(
        `https://mybusinessbusinessinformation.googleapis.com/v1/${locationResource}?readMask=name,title,phoneNumbers,storefrontAddress,websiteUri,regularHours,profile`,
        { headers: { Authorization: `Bearer ${token.accessToken}` } }
      ),
      fetch(
        `https://mybusiness.googleapis.com/v4/${accountLocationResource}/reviews?pageSize=20`,
        { headers: { Authorization: `Bearer ${token.accessToken}` } }
      ),
      fetch(
        `https://mybusiness.googleapis.com/v4/${accountLocationResource}/localPosts?pageSize=10`,
        { headers: { Authorization: `Bearer ${token.accessToken}` } }
      ),
    ]);

    if (!locRes.ok) {
      const errText = await locRes.text();
      await db
        .prepare(
          `UPDATE gbp_connections SET connection_status = 'error', last_error = ?, updated_at = datetime('now') WHERE id = 'default'`
        )
        .bind(`HTTP ${locRes.status}: ${errText.slice(0, 300)}`)
        .run();

      return {
        connected: false,
        apiApprovalRequired: locRes.status === 403 || locRes.status === 401,
        connectionStatus: 'error',
        syncMode: conn ? String(conn.sync_mode) : 'website_only',
        reason: `GBP API responded with HTTP ${locRes.status}: ${errText.slice(0, 220)}`,
        location: null,
        reviews: [],
        posts: [],
        performance: null,
      };
    }

    const locationData = await locRes.json();
    const reviewsData = reviewsRes.ok ? ((await reviewsRes.json()) as { reviews?: unknown[] }) : { reviews: [] };
    const postsData = postsRes.ok ? ((await postsRes.json()) as { localPosts?: unknown[] }) : { localPosts: [] };

    await db
      .prepare(
        `UPDATE gbp_connections
         SET account_name = ?, location_name = ?, location_title = ?, connection_status = 'connected', last_error = '', last_sync_at = datetime('now'), updated_at = datetime('now')
         WHERE id = 'default'`
      )
      .bind(
        `accounts/${accountId}`,
        locationResource,
        String((locationData as { title?: string }).title ?? 'Fresh Salon')
      )
      .run();

    return {
      connected: true,
      apiApprovalRequired: false,
      connectionStatus: 'connected',
      syncMode: conn ? String(conn.sync_mode) : 'website_only',
      location: locationData,
      reviews: reviewsData.reviews ?? [],
      posts: postsData.localPosts ?? [],
      performance: null,
    };
  } catch (err) {
    return {
      connected: false,
      apiApprovalRequired: false,
      connectionStatus: 'error',
      syncMode: conn ? String(conn.sync_mode) : 'website_only',
      reason: err instanceof Error ? err.message : 'GBP API request failed.',
      location: null,
      reviews: [],
      posts: [],
      performance: null,
    };
  }
}
