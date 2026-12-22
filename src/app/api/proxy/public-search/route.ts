/**
 * /api/proxy/public-search
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side proxy for GET /api/public/search on api.flashmed.in
 *
 * Why proxy:
 *  - Avoids CORS preflight from browser → backend
 *  - Hides the real backend URL from the network tab
 *  - Adds X-Forwarded-From header so backend can distinguish web traffic
 *  - Adds a 10-second edge cache via Cache-Control so identical queries
 *    at the same CDN PoP are served without hitting the backend
 *
 * Rate limiting: handled at the backend (public tier: 20 req/min per IP)
 * and also at the edge middleware (global 300 req/min per IP).
 *
 * GET /api/proxy/public-search?q=<query>&type=<type>&limit=<n>
 */

import { NextRequest, NextResponse } from 'next/server';

const BACKEND = process.env.BACKEND_URL || 'https://api.flashmed.in';
const TIMEOUT_MS = 12_000;

export const runtime = 'edge'; // runs on Vercel Edge Network globally — zero cold start

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const q     = (searchParams.get('q') || '').trim();
  const type  = (searchParams.get('type') || 'all').trim();
  const limit = searchParams.get('limit') || '20';

  // Minimal validation — backend does full validation
  if (!q || q.length < 2) {
    return NextResponse.json(
      { success: false, error: 'Query must be at least 2 characters.', results: [] },
      { status: 400 }
    );
  }

  const params = new URLSearchParams({ q, type, limit });
  const url = `${BACKEND}/api/public/search?${params.toString()}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'X-Forwarded-From': 'flashmed-web',
        'Accept': 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    const data = await res.json().catch(() => ({ success: false, error: 'Parse error', results: [] }));

    const response = NextResponse.json(data, { status: res.status });
    // Edge cache: 10 seconds. Backend has Redis 15s cache already.
    // Together they protect the DB from thundering herds of identical queries.
    response.headers.set('Cache-Control', 'public, max-age=10, stale-while-revalidate=30');
    return response;
  } catch (err: unknown) {
    clearTimeout(timer);
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return NextResponse.json(
      {
        success: false,
        error: isTimeout
          ? 'Search timed out. Please try again.'
          : 'Search temporarily unavailable.',
        results: [],
      },
      { status: 503 }
    );
  }
}
