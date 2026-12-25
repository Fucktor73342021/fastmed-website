import { NextRequest } from 'next/server';
import { callBackendAiBooking } from '@/lib/aiBookingGateway';

export const runtime = 'nodejs';

async function handleLookup(
  req: NextRequest,
  referenceCode: string,
  patientPhone?: string,
  token?: string,
) {
  const cleanRef = referenceCode.trim().toUpperCase();
  if (!/^FMAI-[A-Z0-9]{4,12}$/.test(cleanRef)) {
    return Response.json(
      { success: false, code: 'INVALID_REFERENCE', error: 'Invalid referenceCode (expected FMAI-XXXXXX).' },
      { status: 400 },
    );
  }

  const qs = new URLSearchParams();
  if (patientPhone) qs.set('patientPhone', patientPhone);
  if (token) qs.set('token', token);
  const path = `/api/ai-booking/status/${encodeURIComponent(cleanRef)}${qs.toString() ? `?${qs.toString()}` : ''}`;

  const upstream = await callBackendAiBooking(path, {
    method: 'GET',
    incomingHeaders: req.headers,
  });

  return Response.json(upstream.data, {
    status: upstream.status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  return handleLookup(
    req,
    searchParams.get('referenceCode') || '',
    searchParams.get('patientPhone') || undefined,
    searchParams.get('token') || undefined,
  );
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  return handleLookup(
    req,
    String(body?.referenceCode || ''),
    typeof body?.patientPhone === 'string' ? body.patientPhone : undefined,
    typeof body?.statusToken === 'string' ? body.statusToken : undefined,
  );
}
