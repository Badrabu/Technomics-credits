import { normalizePlan, type Plan } from '../core/entitlements';
import type { AlertDirection, AlertMetric, AlertSeverity } from '../contexts/AuthContext';

export interface Me {
  id: string;
  email: string;
  plan: Plan;
}

export interface WorkerAlertRule {
  id: string;
  bondId: string;
  metric: AlertMetric;
  direction: AlertDirection;
  threshold: number;
  severity: AlertSeverity;
  enabled: boolean;
  createdAt?: string;
}

export type FetchLike = typeof fetch;

export function normalizeApiBaseUrl(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().replace(/\/+$/, '') : '';
}

const RAW_VITE_API_URL: unknown =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_API_URL
    : undefined;

export const API_BASE_URL: string = normalizeApiBaseUrl(RAW_VITE_API_URL);

export function buildApiUrl(path: string, baseUrl: string = API_BASE_URL): string {
  const cleanBase = normalizeApiBaseUrl(baseUrl);
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return cleanBase ? `${cleanBase}${cleanPath}` : cleanPath;
}

function isJsonResponse(response: Response): boolean {
  const contentType = response.headers.get('content-type') ?? '';
  return contentType.toLowerCase().includes('application/json');
}

async function readJsonSafe(response: Response): Promise<unknown | null> {
  if (!isJsonResponse(response)) return null;
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}

export async function fetchMe(fetchImpl: FetchLike = globalThis.fetch): Promise<Me | null> {
  const response = await fetchImpl(buildApiUrl('/api/me'), { credentials: 'include' });
  if (!response.ok) return null;
  const body = await readJsonSafe(response);
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const rec = body as Record<string, unknown>;
  if (typeof rec.id !== 'string' || typeof rec.email !== 'string') return null;
  return {
    id: rec.id,
    email: rec.email,
    plan: normalizePlan(rec.plan),
  };
}

export async function requestSignIn(
  email: string,
  fetchImpl: FetchLike = globalThis.fetch
): Promise<{ ok: true } | { ok: false; error: string }> {
  const response = await fetchImpl(buildApiUrl('/api/auth/request'), {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });

  const body = await readJsonSafe(response);
  if (response.ok && body && typeof body === 'object' && (body as { ok?: unknown }).ok === true) {
    return { ok: true };
  }

  const errCode =
    body && typeof body === 'object' ? (body as { error?: unknown }).error : undefined;
  if (response.status === 400 && errCode === 'invalid_email') {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (response.status === 503 && errCode === 'email_unavailable') {
    return { ok: false, error: 'We could not send the sign-in email right now. Please try again shortly.' };
  }
  return {
    ok: false,
    error: 'Sign-in API is unavailable here yet. Deploy the Cloudflare Worker /api/* route first.',
  };
}

export async function logoutSession(fetchImpl: FetchLike = globalThis.fetch): Promise<void> {
  try {
    await fetchImpl(buildApiUrl('/api/auth/logout'), { method: 'POST', credentials: 'include' });
  } catch {
    // Ignore transient logout network issues; local session still clears.
  }
}

export async function fetchWatchlist(fetchImpl: FetchLike = globalThis.fetch): Promise<string[]> {
  const response = await fetchImpl(buildApiUrl('/api/watchlist'), { credentials: 'include' });
  if (!response.ok) return [];
  const body = await readJsonSafe(response);
  if (!body || typeof body !== 'object') return [];
  const ids = (body as { bondIds?: unknown }).bondIds;
  return Array.isArray(ids) ? ids.filter((v): v is string => typeof v === 'string') : [];
}

export async function saveWatchlist(
  bondIds: string[],
  fetchImpl: FetchLike = globalThis.fetch
): Promise<{ ok: true; bondIds: string[] } | { ok: false; status: number; error: string }> {
  const response = await fetchImpl(buildApiUrl('/api/watchlist'), {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bondIds }),
  });
  const body = await readJsonSafe(response);
  if (response.ok && body && typeof body === 'object') {
    const saved = (body as { bondIds?: unknown }).bondIds;
    return {
      ok: true,
      bondIds: Array.isArray(saved)
        ? saved.filter((v): v is string => typeof v === 'string')
        : bondIds,
    };
  }
  const errCode =
    body && typeof body === 'object' && typeof (body as { error?: unknown }).error === 'string'
      ? (body as { error: string }).error
      : `http_${response.status}`;
  return { ok: false, status: response.status, error: errCode };
}

export async function fetchAlertRules(
  fetchImpl: FetchLike = globalThis.fetch
): Promise<WorkerAlertRule[]> {
  const response = await fetchImpl(buildApiUrl('/api/alert-rules'), { credentials: 'include' });
  if (!response.ok) return [];
  const body = await readJsonSafe(response);
  if (!body || typeof body !== 'object') return [];
  const rawRules = (body as { rules?: unknown }).rules;
  return Array.isArray(rawRules) ? (rawRules as WorkerAlertRule[]) : [];
}

export async function createAlertRuleApi(
  input: {
    bondId: string;
    metric: AlertMetric;
    direction: AlertDirection;
    threshold: number;
    severity: AlertSeverity;
  },
  fetchImpl: FetchLike = globalThis.fetch
): Promise<{ ok: true; rule: WorkerAlertRule } | { ok: false; status: number; error: string }> {
  const response = await fetchImpl(buildApiUrl('/api/alert-rules'), {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const body = await readJsonSafe(response);
  if (response.ok && body && typeof body === 'object') {
    return { ok: true, rule: body as WorkerAlertRule };
  }
  const errCode =
    body && typeof body === 'object' && typeof (body as { error?: unknown }).error === 'string'
      ? (body as { error: string }).error
      : `http_${response.status}`;
  return { ok: false, status: response.status, error: errCode };
}

export async function deleteAlertRuleApi(
  ruleId: string,
  fetchImpl: FetchLike = globalThis.fetch
): Promise<boolean> {
  const response = await fetchImpl(buildApiUrl(`/api/alert-rules/${encodeURIComponent(ruleId)}`), {
    method: 'DELETE',
    credentials: 'include',
  });
  return response.ok;
}
