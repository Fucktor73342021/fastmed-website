/**
 * /api/proxy/public-profile
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side proxy for the three public profile endpoints:
 *   GET /api/public/profile/doctor/:id
 *   GET /api/public/profile/clinic/:uid
 *   GET /api/public/profile/pharmacy/:uid
 *
 * Usage:
 *   GET /api/proxy/public-profile?type=doctor&id=<doctorId>
 *   GET /api/proxy/public-profile?type=clinic&id=<facilityUid>
 *   GET /api/proxy/public-profile?type=pharmacy&id=<uid>
 *
 * Responses are edge-cached for 30 seconds (backend caches 5 min in Redis).
 * Together they serve millions of profile views without hitting the DB.
 */

import { NextRequest, NextResponse } from 'next/server';

const BACKEND = process.env.BACKEND_URL || 'https://api.flashmed.in';
const TIMEOUT_MS = 12_000;

// ID validation — same as backend (alphanumeric + _ -)
const ID_RE = /^[a-zA-Z0-9_\-]{1,128}$/;

// Map type → backend path segment
const TYPE_PATH: Record<string, string> = {
  doctor:   'doctor',
  clinic:   'clinic',
  pharmacy: 'pharmacy',
};

export const runtime = 'edge';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const type = (searchParams.get('type') || '').trim().toLowerCase();
  const id   = (searchParams.get('id')   || '').trim();

  if (!TYPE_PATH[type]) {
    return NextResponse.json(
      { success: false, error: 'Invalid profile type. Use: doctor | clinic | pharmacy' },
      { status: 400 }
    );
  }

  if (!id || !ID_RE.test(id)) {
    return NextResponse.json(
      { success: false, error: 'Invalid ID format' },
      { status: 400 }
    );
  }

  const pathSegment = TYPE_PATH[type];
  const url = `${BACKEND}/api/public/profile/${pathSegment}/${encodeURIComponent(id)}`;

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

    const data = await res.json().catch(() => ({ success: false, error: 'Parse error' }));

    const response = NextResponse.json(data, { status: res.status });
    // Cache profiles for 30 seconds at the edge (backend Redis caches for 5 min)
    if (res.ok) {
      response.headers.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    } else {
      response.headers.set('Cache-Control', 'no-store');
    }
    return response;
  } catch (err: unknown) {
    clearTimeout(timer);
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return NextResponse.json(
      {
        success: false,
        error: isTimeout
          ? 'Request timed out. Please try again.'
          : 'Profile temporarily unavailable.',
      },
      { status: 503 }
    );
  }
}
