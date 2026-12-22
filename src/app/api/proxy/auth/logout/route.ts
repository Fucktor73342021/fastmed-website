import { NextRequest } from 'next/server';
import { proxyToBackend, extractToken, clearCookieToken } from '@/lib/proxy';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    const token = extractToken(req);
    if (token) {
      await proxyToBackend({
        path: '/api/auth/logout',
        method: 'POST',
        token,
      }).catch(() => null);
    }
  } catch {
    // Always clear session cookie even if backend revocation request fails
  }
  return clearCookieToken();
}
