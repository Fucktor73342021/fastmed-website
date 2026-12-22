import { NextRequest } from 'next/server';
import { proxyToBackend, extractToken, jsonError, forwardJson } from '@/lib/proxy';

export const runtime = 'edge';

const TXN_RE = /^[a-zA-Z0-9_-]{6,64}$/;

export async function POST(req: NextRequest) {
  try {
    const token = extractToken(req);
    if (!token) return jsonError('Authentication required', 401);

    const body = await req.json().catch(() => ({}));
    const txnid = String(body?.txnid || body?.cfOrderId || '').trim();

    if (!txnid || !TXN_RE.test(txnid)) {
      return jsonError('Valid txnid is required', 400);
    }

    const upstream = await proxyToBackend({
      path: '/api/payments/payu/confirm-paid',
      method: 'POST',
      token,
      body: {
        ...body,
        txnid,
        orderType: 'doctor_booking',
      },
      timeoutMs: 20_000,
    });

    return forwardJson(upstream, 'Payment confirmation pending');
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
