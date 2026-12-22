import { NextRequest } from 'next/server';
import { proxyToBackend, jsonError, setCookieToken } from '@/lib/proxy';

export const runtime = 'edge';

const BLOCKED_PORTAL_ROLES = new Set(['seller', 'pharmacy', 'delivery', 'delivery_partner', 'admin', 'lab']);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawPhone = String(body?.phone || '').replace(/\D/g, '').slice(-10);
    const otp = String(body?.otp || '').replace(/\D/g, '');

    if (!/^\d{10}$/.test(rawPhone)) {
      return jsonError('Invalid 10-digit phone number', 400);
    }
    if (!/^\d{4,6}$/.test(otp)) {
      return jsonError('Enter a valid 6-digit OTP', 400);
    }

    const upstream = await proxyToBackend({
      path: '/api/auth/verify-otp-unified',
      method: 'POST',
      body: { phone: rawPhone, otp },
    });

    const data = await upstream.json().catch(() => ({ success: false, error: 'Verification failed' }));

    if (!upstream.ok) {
      return new Response(JSON.stringify(data), {
        status: upstream.status,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      });
    }

    const role = String(data?.role || data?.user?.role || '').toLowerCase();
    if (data?.exists && role && BLOCKED_PORTAL_ROLES.has(role)) {
      return jsonError('This portal is for patient accounts only.', 403, { code: 'PATIENT_PORTAL_ONLY' });
    }

    const baseRes = new Response(JSON.stringify(data), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });

    if (data?.exists && data?.token) {
      return setCookieToken(baseRes, data.token);
    }
    return baseRes;
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
