import { NextRequest } from 'next/server';
import { proxyToBackend, jsonError, forwardJson } from '@/lib/proxy';

export const runtime = 'edge';

const ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    if (!id || !ID_RE.test(id)) {
      return jsonError('Invalid doctor ID', 400);
    }

    const upstream = await proxyToBackend({
      path: `/api/public/profile/doctor/${encodeURIComponent(id)}/clinics`,
      method: 'GET',
    });

    return forwardJson(upstream, 'Failed to load clinic locations', 'public, max-age=60, stale-while-revalidate=120');
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
