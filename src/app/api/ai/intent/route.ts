import { NextRequest } from 'next/server';
import { callBackendAiBooking } from '@/lib/aiBookingGateway';

export const runtime = 'nodejs';

const ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const doctorId = String(body?.doctorId || '').trim();
  const slotDate = String(body?.slotDate || '').trim();

  if (!doctorId || !ID_RE.test(doctorId)) {
    return Response.json(
      { success: false, code: 'INVALID_DOCTOR_ID', error: 'Valid doctorId is required.' },
      { status: 400 },
    );
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(slotDate)) {
    return Response.json(
      { success: false, code: 'INVALID_DATE', error: 'slotDate must be YYYY-MM-DD.' },
      { status: 400 },
    );
  }

  const upstream = await callBackendAiBooking('/api/ai-booking/intent', {
    method: 'POST',
    incomingHeaders: req.headers,
    fallbackDoctorId: doctorId,
    body: {
      doctorId,
      slotDate,
      slotTime: body?.slotTime ? String(body.slotTime).slice(0, 8) : undefined,
      consultationMode: body?.consultationMode === 'online' ? 'online' : 'offline',
      agentPlatform: body?.agentPlatform ? String(body.agentPlatform).slice(0, 40) : 'mcp',
    },
  });

  return Response.json(upstream.data, {
    status: upstream.status,
    headers: { 'Cache-Control': 'no-store' },
  });
}
