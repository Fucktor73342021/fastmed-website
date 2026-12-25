import { NextRequest, NextResponse } from 'next/server';

/* ═══════════════════════════════════════════════════════════════════
   FlashMed — Next.js 16 Edge/Server Request Proxy
   Responsibilities:
   1. Per-IP & per-route sliding-window rate limiting
   2. Security headers (HSTS, CSP, XFO, XCTO, Referrer, Permissions)
   3. Edge auth guard for dashboard routes (keeps doctor profiles & QRs public)
   4. Scanner/scraper bot blocking (allows Search Engine crawlers & social previews)
   5. Strict origin CORS + www -> apex canonical redirect
   ═══════════════════════════════════════════════════════════════════ */

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icons|manifest.json|manifest.webmanifest|robots.txt|sitemap.xml).*)',
  ],
};

interface RateRecord {
  count: number;
  resetAt: number;
}
const ipStore = new Map<string, RateRecord>();
const routeStore = new Map<string, RateRecord>();

function getIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  );
}

interface RateLimitConfig {
  windowMs: number;
  max: number;
}

function rateLimit(key: string, cfg: RateLimitConfig, store: Map<string, RateRecord>) {
  const now = Date.now();
  const rec = store.get(key);
  if (!rec || rec.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + cfg.windowMs });
    return { allowed: true, remaining: cfg.max - 1, resetAt: now + cfg.windowMs };
  }
  rec.count += 1;
  const allowed = rec.count <= cfg.max;
  return { allowed, remaining: Math.max(0, cfg.max - rec.count), resetAt: rec.resetAt };
}

let lastClean = Date.now();
function maybeClean() {
  const now = Date.now();
  if (now - lastClean < 5 * 60_000) return;
  lastClean = now;
  for (const [k, v] of ipStore) if (v.resetAt <= now) ipStore.delete(k);
  for (const [k, v] of routeStore) if (v.resetAt <= now) routeStore.delete(k);
}

const ROUTE_LIMITS: Record<string, RateLimitConfig> = {
  '/api/proxy/auth/send-otp':                  { windowMs: 60_000, max: 3 },
  '/api/proxy/auth/resend-otp':                { windowMs: 60_000, max: 3 },
  '/api/proxy/auth/verify-otp':                { windowMs: 60_000, max: 6 },
  '/api/proxy/auth/verify-otp-unified':        { windowMs: 60_000, max: 6 },
  '/api/proxy/auth/register-otp':              { windowMs: 60_000, max: 4 },
  '/api/proxy/auth/login':                     { windowMs: 60_000, max: 10 },
  '/api/proxy/auth/register':                  { windowMs: 60_000, max: 4 },
  '/api/proxy/auth/reset-password':            { windowMs: 60_000, max: 3 },
  '/api/proxy/doctors/book':                   { windowMs: 60_000, max: 6 },
  '/api/proxy/payments/payu/create-order':     { windowMs: 60_000, max: 6 },
  '/api/proxy/consent':                        { windowMs: 60_000, max: 10 },
  '/api/ai/intent':                            { windowMs: 60_000, max: 12 },
  '/api/ai/book':                              { windowMs: 60_000, max: 6 },
  '/api/ai/cancel':                            { windowMs: 60_000, max: 8 },
  '/api/mcp':                                  { windowMs: 60_000, max: 45 },
};

const GLOBAL_LIMIT: RateLimitConfig = { windowMs: 60_000, max: 360 };

const BOT_PATTERNS = [
  /sqlmap/i, /nikto/i, /nmap/i, /masscan/i,
  /python-requests\/[0-9]/i, /go-http-client/i,
  /curl\/[0-9]/i, /wget\//i, /libwww-perl/i,
  /scrapy/i, /zgrab/i, /nuclei/i,
];

const AUTH_ROUTES = [
  '/home',
  '/appointments',
  '/orders',
  '/doctor',
  '/blood-sos',
  '/profile',
  '/wallet',
  '/referral',
  '/subscription',
  '/notifications',
];

const ALWAYS_PUBLIC_PREFIXES = [
  '/doctors',
  '/d/',
  '/book/',
  '/c/',
  '/p/',
  '/.well-known/',
];

function applySecurityHeaders(res: NextResponse, isLocalHttp = false): NextResponse {
  if (!isLocalHttp) {
    res.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
  res.headers.set('X-Frame-Options', 'DENY');
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(self), payment=(self), usb=()',
  );
  res.headers.set('X-XSS-Protection', '1; mode=block');
  res.headers.set('X-DNS-Prefetch-Control', 'on');

  const cspDirectives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://*.flashmed.in https://firebasestorage.googleapis.com https://*.amazonaws.com https://*.googleusercontent.com https://*.tile.openstreetmap.org",
    "connect-src 'self' https://api.flashmed.in https://*.googleapis.com https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com wss://*.firebaseio.com https://nominatim.openstreetmap.org",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://*.payu.in https://secure.payu.in https://test.payu.in",
  ];
  if (!isLocalHttp) {
    cspDirectives.push('upgrade-insecure-requests');
  }
  res.headers.set('Content-Security-Policy', cspDirectives.join('; '));

  res.headers.delete('X-Powered-By');
  res.headers.delete('Server');
  return res;
}

const ALLOWED_ORIGINS = [
  'https://flashmed.in',
  'https://www.flashmed.in',
  'http://localhost:3000',
  'http://localhost:3001',
];

function handleCors(req: NextRequest, res: NextResponse): NextResponse {
  const origin = req.headers.get('origin') || '';
  const pathname = req.nextUrl?.pathname || '';
  const isAiPublicEndpoint =
    pathname === '/api/mcp' ||
    pathname.startsWith('/api/ai/') ||
    pathname === '/openapi-ai.json' ||
    pathname.startsWith('/.well-known/');

  if (isAiPublicEndpoint) {
    res.headers.set('Access-Control-Allow-Origin', '*');
  } else if (ALLOWED_ORIGINS.includes(origin)) {
    res.headers.set('Access-Control-Allow-Origin', origin);
    res.headers.set('Vary', 'Origin');
  }
  res.headers.set('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.headers.set(
    'Access-Control-Allow-Headers',
    'Content-Type,Authorization,X-Idempotency-Key,X-FlashMed-AI-Key,X-AI-Platform,Mcp-Session-Id',
  );
  res.headers.set('Access-Control-Max-Age', '86400');
  return res;
}

export default function proxy(req: NextRequest) {
  maybeClean();

  const { pathname, search } = req.nextUrl;
  const ip = getIp(req);
  const ua = req.headers.get('user-agent') || '';

  const host = req.headers.get('host') || '';
  const isLocalHttp =
    req.nextUrl.protocol === 'http:' &&
    (host.startsWith('localhost') || host.startsWith('127.0.0.1'));

  if (req.method === 'OPTIONS') {
    const res = new NextResponse(null, { status: 204 });
    return applySecurityHeaders(handleCors(req, res), isLocalHttp);
  }

  /* Canonical www -> apex redirect */
  if (host.startsWith('www.')) {
    const url = req.nextUrl.clone();
    url.host = host.replace(/^www\./, '');
    return NextResponse.redirect(url, { status: 301 });
  }

  /* Always-public SEO pages, doctor profiles, QR links & Digital Asset Links */
  if (ALWAYS_PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) {
    const res = NextResponse.next();
    if (pathname.startsWith('/.well-known/')) {
      res.headers.set('Cache-Control', 'public, max-age=3600');
    }
    return applySecurityHeaders(res, isLocalHttp);
  }

  const isAiMachinePath =
    pathname === '/api/mcp' ||
    pathname.startsWith('/api/ai/') ||
    pathname === '/openapi-ai.json';

  /* Block vulnerability scanners on human pages (preserves Googlebot / Bingbot / AI machine endpoints) */
  if (!isAiMachinePath && BOT_PATTERNS.some((p) => p.test(ua))) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  const global = rateLimit(ip, GLOBAL_LIMIT, ipStore);
  if (!global.allowed) {
    return new NextResponse(
      JSON.stringify({ error: 'Too many requests. Please slow down.' }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': String(Math.max(1, Math.ceil((global.resetAt - Date.now()) / 1000))),
          'X-RateLimit-Limit': String(GLOBAL_LIMIT.max),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': String(global.resetAt),
        },
      },
    );
  }

  const routeCfg = ROUTE_LIMITS[pathname];
  if (routeCfg) {
    const routeKey = `${ip}:${pathname}`;
    const limit = rateLimit(routeKey, routeCfg, routeStore);
    if (!limit.allowed) {
      return new NextResponse(
        JSON.stringify({ error: 'Rate limit exceeded for this action. Please wait a moment.' }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': String(Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000))),
            'X-RateLimit-Limit': String(routeCfg.max),
            'X-RateLimit-Remaining': '0',
          },
        },
      );
    }
  }

  /* Edge auth guard for private dashboard pages (preserves full path + query string) */
  const isAuthRoute = AUTH_ROUTES.some((r) => pathname === r || pathname.startsWith(r + '/'));
  if (isAuthRoute) {
    const rawToken = req.cookies.get('fm_token')?.value;
    let token: string | null = null;
    if (rawToken) {
      try {
        token = decodeURIComponent(rawToken);
      } catch {
        token = rawToken;
      }
    }
    if (!token) {
      const loginUrl = req.nextUrl.clone();
      loginUrl.pathname = '/login';
      loginUrl.search = '';
      loginUrl.searchParams.set('redirect', `${pathname}${search || ''}`);
      return applySecurityHeaders(NextResponse.redirect(loginUrl), isLocalHttp);
    }
  }

  const res = NextResponse.next();
  applySecurityHeaders(res, isLocalHttp);
  handleCors(req, res);
  res.headers.set('X-RateLimit-Limit', String(GLOBAL_LIMIT.max));
  res.headers.set('X-RateLimit-Remaining', String(global.remaining));
  return res;
}
