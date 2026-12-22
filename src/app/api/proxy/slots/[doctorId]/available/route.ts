import { NextRequest } from 'next/server';
import { proxyToBackend, jsonError, forwardJson } from '@/lib/proxy';

export const runtime = 'edge';

const ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ doctorId: string }> },
) {
  try {
    const { doctorId } = await context.params;
    if (!doctorId || !ID_RE.test(doctorId)) {
      return jsonError('Invalid doctor ID', 400);
    }

    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date') || '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return jsonError('Valid date (YYYY-MM-DD) is required', 400);
    }

    const upstream = await proxyToBackend({
      path: `/api/slots/${encodeURIComponent(doctorId)}/available?date=${encodeURIComponent(date)}`,
      method: 'GET',
    });

    return forwardJson(upstream, 'Failed to load available slots', 'public, max-age=5, stale-while-revalidate=10');
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
