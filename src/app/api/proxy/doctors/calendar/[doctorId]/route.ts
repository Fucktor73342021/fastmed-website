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
    const qs = new URLSearchParams();
    const from = searchParams.get('from');
    const days = searchParams.get('days');
    if (from) qs.set('from', from);
    if (days) qs.set('days', days);

    const queryStr = qs.toString();
    const upstream = await proxyToBackend({
      path: `/api/doctors/calendar/${encodeURIComponent(doctorId)}${queryStr ? `?${queryStr}` : ''}`,
      method: 'GET',
    });

    return forwardJson(upstream, 'Failed to load availability calendar', 'public, max-age=15, stale-while-revalidate=30');
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
