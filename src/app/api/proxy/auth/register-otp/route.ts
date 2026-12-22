import { NextRequest } from 'next/server';
import { proxyToBackend, jsonError, setCookieToken } from '@/lib/proxy';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawPhone = String(body?.phone || '').replace(/\D/g, '').slice(-10);
    const name = String(body?.name || '').trim().slice(0, 100);

    if (!/^\d{10}$/.test(rawPhone)) {
      return jsonError('Invalid 10-digit phone number', 400);
    }
    if (name.length < 2) {
      return jsonError('Please enter your full name (at least 2 characters)', 400);
    }

    const upstream = await proxyToBackend({
      path: '/api/auth/register-otp',
      method: 'POST',
      body: { phone: rawPhone, name },
    });

    const data = await upstream.json().catch(() => ({ success: false, error: 'Registration failed' }));
    if (!upstream.ok) {
      return new Response(JSON.stringify(data), {
        status: upstream.status,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      });
    }

    const baseRes = new Response(JSON.stringify(data), {
      status: upstream.status,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });

    if (data?.token) {
      return setCookieToken(baseRes, data.token);
    }
    return baseRes;
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
