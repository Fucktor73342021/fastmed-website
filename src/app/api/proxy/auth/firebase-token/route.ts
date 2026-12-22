import { NextRequest } from 'next/server';
import { proxyToBackend, extractToken, jsonError, forwardJson } from '@/lib/proxy';

export const runtime = 'edge';

export async function GET(req: NextRequest) {
  try {
    const token = extractToken(req);
    if (!token) return jsonError('Unauthorized', 401);

    const upstream = await proxyToBackend({
      path: '/api/auth/firebase-token',
      method: 'GET',
      token,
    });

    return forwardJson(upstream, 'Failed to fetch Firebase token', 'private, no-store');
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
