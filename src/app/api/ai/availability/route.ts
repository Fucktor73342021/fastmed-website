import { NextRequest } from 'next/server';
import { getDoctorAvailabilityForAi } from '@/lib/aiBookingGateway';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const doctorId = searchParams.get('doctorId') || searchParams.get('id') || '';
  const date = searchParams.get('date') || undefined;
  const result = await getDoctorAvailabilityForAi(doctorId, date);

  return Response.json(result, {
    status: result.success ? 200 : result.code === 'DOCTOR_NOT_FOUND' ? 404 : 400,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const doctorId = String(body?.doctorId || body?.id || '').trim();
  const date = typeof body?.date === 'string' ? body.date : undefined;
  const result = await getDoctorAvailabilityForAi(doctorId, date);

  return Response.json(result, {
    status: result.success ? 200 : result.code === 'DOCTOR_NOT_FOUND' ? 404 : 400,
    headers: { 'Cache-Control': 'no-store' },
  });
}
