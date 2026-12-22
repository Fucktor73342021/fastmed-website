import { NextRequest } from 'next/server';
import { proxyToBackend, extractToken, jsonError, forwardJson } from '@/lib/proxy';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    const token = extractToken(req);
    if (!token) return jsonError('Unauthorized', 401);

    const body = await req.json().catch(() => ({}));
    if (!body?.consentType || body.accepted === undefined) {
      return jsonError('consentType and accepted are required', 400);
    }

    const upstream = await proxyToBackend({
      path: '/api/v2/consent',
      method: 'POST',
      token,
      body: {
        consentType: String(body.consentType),
        accepted: Boolean(body.accepted),
        version: body.version ? String(body.version) : undefined,
      },
    });

    return forwardJson(upstream, 'Failed to record consent');
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
