import { NextRequest } from 'next/server';
import { proxyToBackend, jsonError, forwardJson } from '@/lib/proxy';

export const runtime = 'edge';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const qs = new URLSearchParams();
    for (const key of ['date', 'lat', 'lng', 'radiusKm', 'limit']) {
      const val = searchParams.get(key);
      if (val !== null && val !== '') qs.set(key, val);
    }

    const queryStr = qs.toString();
    const upstream = await proxyToBackend({
      path: `/api/doctors/available-on${queryStr ? `?${queryStr}` : ''}`,
      method: 'GET',
    });

    return forwardJson(upstream, 'Failed to load available doctors', 'public, max-age=30, stale-while-revalidate=60');
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
