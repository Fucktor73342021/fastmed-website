import { NextRequest } from 'next/server';
import { callBackendAiBooking } from '@/lib/aiBookingGateway';

export const runtime = 'nodejs';

async function handleCancel(req: NextRequest, body: Record<string, unknown>) {
  const cleanRef = String(body?.referenceCode || '').trim().toUpperCase();
  if (!/^FMAI-[A-Z0-9]{4,12}$/.test(cleanRef)) {
    return Response.json(
      { success: false, code: 'INVALID_REFERENCE', error: 'Valid referenceCode (FMAI-XXXXXX) is required.' },
      { status: 400 },
    );
  }

  const upstream = await callBackendAiBooking(`/api/ai-booking/cancel/${encodeURIComponent(cleanRef)}`, {
    method: 'POST',
    incomingHeaders: req.headers,
    body: {
      patientPhone: typeof body?.patientPhone === 'string' ? body.patientPhone : undefined,
      statusToken: typeof body?.statusToken === 'string' ? body.statusToken : undefined,
      reason: typeof body?.reason === 'string' ? body.reason.slice(0, 120) : undefined,
    },
  });

  return Response.json(upstream.data, {
    status: upstream.status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  return handleCancel(req, body);
}

export async function DELETE(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const ref = String(body?.referenceCode || req.nextUrl.searchParams.get('referenceCode') || '');
  return handleCancel(req, {
    referenceCode: ref,
    patientPhone: body?.patientPhone ?? req.nextUrl.searchParams.get('patientPhone'),
    statusToken: body?.statusToken ?? req.nextUrl.searchParams.get('token'),
    reason: body?.reason ?? req.nextUrl.searchParams.get('reason'),
  });
}
