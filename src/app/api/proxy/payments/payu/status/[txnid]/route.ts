import { NextRequest } from 'next/server';
import { proxyToBackend, extractToken, jsonError, forwardJson } from '@/lib/proxy';

export const runtime = 'edge';

const TXN_RE = /^[a-zA-Z0-9_-]{6,64}$/;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ txnid: string }> },
) {
  try {
    const { txnid } = await context.params;
    if (!txnid || !TXN_RE.test(txnid)) {
      return jsonError('Invalid transaction ID', 400);
    }

    const token = extractToken(req);
    const upstream = await proxyToBackend({
      path: `/api/payments/payu/status/${encodeURIComponent(txnid)}`,
      method: 'GET',
      token,
      timeoutMs: 12_000,
    });

    return forwardJson(upstream, 'Unable to check payment status', 'no-store');
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
