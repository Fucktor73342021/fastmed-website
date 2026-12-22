import { NextRequest } from 'next/server';
import { proxyToBackend, extractToken, jsonError, forwardJson } from '@/lib/proxy';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    const token = extractToken(req);
    if (!token) return jsonError('Authentication required for payment', 401);

    const body = await req.json().catch(() => ({}));
    if (!body?.orderId || !body?.customerPhone || !body?.doctorBookingMeta?.doctorId) {
      return jsonError('Missing required doctor booking payment fields', 400);
    }

    // Scope web payment initiation strictly to doctor bookings
    const upstream = await proxyToBackend({
      path: '/api/payments/payu/create-order',
      method: 'POST',
      token,
      body: {
        ...body,
        orderType: 'doctor_booking',
      },
    });

    return forwardJson(upstream, 'Unable to initialize payment');
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
