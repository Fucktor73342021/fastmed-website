import { NextRequest } from 'next/server';
import { proxyToBackend, extractToken, jsonError, forwardJson } from '@/lib/proxy';

export const runtime = 'edge';

const ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export async function PUT(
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

    const body = await req.json().catch(() => ({}));
    const upstream = await proxyToBackend({
      path: `/api/doctors/bookings/${encodeURIComponent(bookingId)}/payment-confirm`,
      method: 'PUT',
      token,
      body: {
        paymentId: body?.paymentId,
        amountPaid: body?.amountPaid,
        paymentMethod: body?.paymentMethod || 'online',
      },
    });

    return forwardJson(upstream, 'Payment confirmation failed');
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
