/**
 * FlashMed Web API Client
 * Routes client calls through same-origin /api/proxy/* so HttpOnly session cookies,
 * strict origin security, and edge caching work uniformly across every browser.
 */

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem('fm_token');
  } catch {
    return null;
  }
}

export function setToken(token: string) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('fm_token', token);
    const isHttps = window.location.protocol === 'https:';
    document.cookie = [
      `fm_token=${encodeURIComponent(token)}`,
      'path=/',
      'max-age=2592000',
      'SameSite=Lax',
      isHttps ? 'Secure' : '',
    ].filter(Boolean).join('; ');
  } catch {
    // non-fatal
  }
}

export function clearToken() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('fm_token');
    localStorage.removeItem('fm_user');
    document.cookie = 'fm_token=; path=/; max-age=0; SameSite=Lax';
  } catch {
    // non-fatal
  }
}

export async function apiRequest<T = Record<string, unknown>>(
  path: string,
  options: RequestInit & { rawBody?: boolean } = {},
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {};

  if (!options.rawBody && options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (options.headers) {
    Object.assign(headers, options.headers as Record<string, string>);
  }

  const normalizedPath = path.startsWith('/api/proxy')
    ? path
    : path.startsWith('/api/')
      ? `/api/proxy${path.slice(4)}`
      : `/api/proxy${path.startsWith('/') ? path : `/${path}`}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 22_000);

  try {
    const res = await fetch(normalizedPath, {
      ...options,
      headers,
      credentials: 'include',
      signal: options.signal ?? controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = (data && (data.error || data.message)) || `Error ${res.status}`;
      const err = new Error(msg) as Error & { status?: number; code?: string; retryAfter?: number; data?: unknown };
      err.status = res.status;
      err.code = data?.code;
      err.retryAfter = data?.retryAfter;
      err.data = data;
      throw err;
    }
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}
