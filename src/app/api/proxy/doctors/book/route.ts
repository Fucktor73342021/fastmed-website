import { NextRequest } from 'next/server';
import { proxyToBackend, extractToken, jsonError, forwardJson } from '@/lib/proxy';

export const runtime = 'edge';

const ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export async function POST(req: NextRequest) {
  try {
    const token = extractToken(req);
    if (!token) return jsonError('Please sign in to book an appointment', 401);

    const body = await req.json().catch(() => ({}));
    const doctorId = String(body?.doctorId || '').trim();
    const slotDate = String(body?.slotDate || '').trim();

    if (!doctorId || !ID_RE.test(doctorId)) {
      return jsonError('Valid doctorId is required', 400);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(slotDate)) {
      return jsonError('Valid slotDate (YYYY-MM-DD) is required', 400);
    }

    const idempotencyKey =
      req.headers.get('x-idempotency-key') ||
      `web-doc-${doctorId}-${slotDate}-${Date.now()}`;

    const upstream = await proxyToBackend({
      path: '/api/doctors/book',
      method: 'POST',
      token,
      idempotencyKey,
      body: {
        doctorId,
        slotDate,
        slotTime: body?.slotTime ? String(body.slotTime).slice(0, 12) : '00:00',
        note: body?.note ? String(body.note).slice(0, 2000) : '',
        symptoms: body?.symptoms ? String(body.symptoms).slice(0, 2000) : '',
        patientName: body?.patientName ? String(body.patientName).trim().slice(0, 120) : '',
        patientPhone: body?.patientPhone ? String(body.patientPhone).trim().slice(0, 20) : '',
        patientAge: body?.patientAge ?? null,
        patientSex: body?.patientSex ?? null,
        consultationMode: body?.consultationMode === 'online' ? 'online' : 'offline',
      },
    });

    return forwardJson(upstream, 'Booking failed');
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
