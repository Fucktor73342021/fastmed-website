import { NextRequest } from 'next/server';
import { proxyToBackend, extractToken, jsonError, forwardJson } from '@/lib/proxy';

export const runtime = 'edge';

const FORWARD_PARAMS = ['q', 'specialty', 'lat', 'lng', 'radiusKm', 'noRadius', 'id', 'doctorCode'] as const;

export async function GET(req: NextRequest) {
  try {
    const token = extractToken(req);
    const { searchParams } = new URL(req.url);

    const qs = new URLSearchParams();
    for (const key of FORWARD_PARAMS) {
      const val = searchParams.get(key);
      if (val !== null && val !== '') qs.set(key, val);
    }
    // Backward compatibility with legacy `?specialization=` query param
    const legacySpec = searchParams.get('specialization');
    if (legacySpec && !qs.has('specialty')) {
      qs.set('specialty', legacySpec);
    }

    const queryStr = qs.toString();
    const upstream = await proxyToBackend({
      path: `/api/doctors${queryStr ? `?${queryStr}` : ''}`,
      method: 'GET',
      token,
    });

    return forwardJson(upstream, 'Failed to load doctors', 'public, max-age=30, stale-while-revalidate=60');
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
