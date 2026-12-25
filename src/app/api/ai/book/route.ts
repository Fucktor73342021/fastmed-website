import { NextRequest } from 'next/server';
import {
  callBackendAiBooking,
  normalizeIndianPhone,
  validateAiPatientName,
} from '@/lib/aiBookingGateway';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));

  const nameCheck = validateAiPatientName(body?.patientName);
  if (!nameCheck.ok) {
    return Response.json(
      { success: false, code: nameCheck.code, error: nameCheck.error },
      { status: 400 },
    );
  }

  const phoneCheck = normalizeIndianPhone(body?.patientPhone);
  if (!phoneCheck.ok) {
    return Response.json(
      { success: false, code: phoneCheck.code, error: phoneCheck.error },
      { status: 400 },
    );
  }

  const hasPartnerKey =
    Boolean(req.headers.get('x-flashmed-ai-key')?.startsWith('fmai_live_')) ||
    Boolean(req.headers.get('authorization')?.startsWith('Bearer fmai_live_'));

  if (!hasPartnerKey && body?.userConfirmedInChat !== true) {
    return Response.json(
      {
        success: false,
        code: 'USER_CONFIRMATION_REQUIRED',
        error: 'Set userConfirmedInChat=true after the patient explicitly confirms booking in chat.',
      },
      { status: 400 },
    );
  }

  if (!hasPartnerKey && !body?.intentToken) {
    return Response.json(
      {
        success: false,
        code: 'INTENT_REQUIRED',
        error: 'intentToken from POST /api/ai/intent is required before confirming booking.',
      },
      { status: 400 },
    );
  }

  const upstream = await callBackendAiBooking('/api/ai-booking/confirm', {
    method: 'POST',
    incomingHeaders: req.headers,
    fallbackDoctorId: typeof body?.doctorId === 'string' ? body.doctorId : undefined,
    body: {
      intentToken: typeof body?.intentToken === 'string' ? body.intentToken : undefined,
      doctorId: typeof body?.doctorId === 'string' ? body.doctorId.trim() : undefined,
      slotDate: typeof body?.slotDate === 'string' ? body.slotDate.trim() : undefined,
      slotTime: typeof body?.slotTime === 'string' ? body.slotTime.trim() : undefined,
      consultationMode: body?.consultationMode === 'online' ? 'online' : 'offline',
      patientName: nameCheck.name,
      patientPhone: phoneCheck.phone10,
      patientAge: body?.patientAge ?? undefined,
      patientSex: body?.patientSex ?? undefined,
      symptoms: typeof body?.symptoms === 'string' ? body.symptoms.slice(0, 1000) : undefined,
      note: typeof body?.note === 'string' ? body.note.slice(0, 1000) : undefined,
      userConfirmedInChat: body?.userConfirmedInChat === true,
      idempotencyKey: typeof body?.idempotencyKey === 'string' ? body.idempotencyKey.slice(0, 128) : undefined,
      agentPlatform: typeof body?.agentPlatform === 'string' ? body.agentPlatform.slice(0, 40) : undefined,
    },
  });

  return Response.json(upstream.data, {
    status: upstream.status,
    headers: { 'Cache-Control': 'no-store' },
  });
}
