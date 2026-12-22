/**
 * Shared proxy utility — used by all /api/proxy/* routes.
 * Forwards requests to api.flashmed.in server-side so the real
 * backend URL is never exposed in the browser network tab.
 */

export const BACKEND =
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'https://api.flashmed.in';

const TIMEOUT_MS = 20_000;

export interface ProxyOptions {
  path: string;
  method: string;
  body?: unknown;
  token?: string | null;
  idempotencyKey?: string | null;
  isFormData?: boolean;
  formData?: FormData;
  timeoutMs?: number;
}

export async function proxyToBackend(opts: ProxyOptions): Promise<Response> {
  const { path, method, body, token, idempotencyKey, isFormData, formData, timeoutMs } = opts;

  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (idempotencyKey) headers['X-Idempotency-Key'] = idempotencyKey;
  if (!isFormData) headers['Content-Type'] = 'application/json';
  headers['X-Forwarded-From'] = 'flashmed-web';
  headers['Accept'] = 'application/json';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs ?? TIMEOUT_MS);

  try {
    const res = await fetch(`${BACKEND}${path}`, {
      method,
      headers,
      body: isFormData ? formData : (body !== undefined ? JSON.stringify(body) : undefined),
      signal: controller.signal,
      cache: 'no-store',
    });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

export function extractToken(req: Request): string | null {
  // 1. HTTP-only cookie (preferred — set by auth proxies)
  const cookieHeader = req.headers.get('cookie') || '';
  const cookieMatch = cookieHeader.match(/(?:^|;\s*)fm_token=([^;]+)/);
  if (cookieMatch?.[1]) {
    try {
      return decodeURIComponent(cookieMatch[1]);
    } catch {
      return cookieMatch[1];
    }
  }

  // 2. Authorization header fallback (for API clients / mobile hybrid)
  const auth = req.headers.get('authorization') || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();

  return null;
}

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>): Response {
  return new Response(JSON.stringify({ success: false, error: message, message, ...(extra || {}) }), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export async function forwardJson(
  upstream: Response,
  fallbackError: string,
  cacheControl = 'no-store',
): Promise<Response> {
  const data = await upstream.json().catch(() => ({ success: false, error: fallbackError }));
  return new Response(JSON.stringify(data), {
    status: upstream.status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': upstream.ok ? cacheControl : 'no-store',
    },
  });
}

export function setCookieToken(res: Response, token: string): Response {
  const isProd = process.env.NODE_ENV === 'production';
  const cookieVal = [
    `fm_token=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${60 * 60 * 24 * 30}`, // 30 days
    isProd ? 'Secure' : '',
  ].filter(Boolean).join('; ');

  const headers = new Headers(res.headers);
  headers.append('Set-Cookie', cookieVal);
  return new Response(res.body, { status: res.status, headers });
}

export function clearCookieToken(): Response {
  const isProd = process.env.NODE_ENV === 'production';
  const cookieVal = [
    'fm_token=',
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
    isProd ? 'Secure' : '',
  ].filter(Boolean).join('; ');

  const headers = new Headers({
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  });
  headers.append('Set-Cookie', cookieVal);
  return new Response(JSON.stringify({ success: true }), { status: 200, headers });
}
