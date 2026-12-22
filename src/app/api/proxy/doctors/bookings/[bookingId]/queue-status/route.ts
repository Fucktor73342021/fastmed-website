import { NextRequest } from 'next/server';
import { proxyToBackend, extractToken, jsonError, forwardJson } from '@/lib/proxy';

export const runtime = 'edge';

const ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ bookingId: string }> },
) {
  try {
    const token = extractToken(req);
    if (!token) return jsonError('Unauthorized', 401);

    const { bookingId } = await context.params;
    if (!bookingId || !ID_RE.test(bookingId)) {
      return jsonError('Invalid bookingId', 400);
    }

    const upstream = await proxyToBackend({
      path: `/api/doctors/bookings/${encodeURIComponent(bookingId)}/queue-status`,
      method: 'GET',
      token,
      timeoutMs: 10_000,
    });

    return forwardJson(upstream, 'Failed to fetch queue status', 'private, no-store');
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
