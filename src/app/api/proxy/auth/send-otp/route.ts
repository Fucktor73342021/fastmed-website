import { NextRequest } from 'next/server';
import { proxyToBackend, jsonError, forwardJson } from '@/lib/proxy';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawPhone = String(body?.phone || '').replace(/\D/g, '').slice(-10);
    const mode = body?.mode ? String(body.mode) : undefined;
    const purpose = body?.purpose ? String(body.purpose) : 'login';

    if (!/^\d{10}$/.test(rawPhone)) {
      return jsonError('Please enter a valid 10-digit mobile number', 400);
    }

    const upstream = await proxyToBackend({
      path: '/api/auth/send-otp',
      method: 'POST',
      body: { phone: rawPhone, mode: mode || 'login', purpose },
    });

    return forwardJson(upstream, 'Failed to send OTP');
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
