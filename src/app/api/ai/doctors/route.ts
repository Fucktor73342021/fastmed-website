import { NextRequest } from 'next/server';
import { searchDoctorsForAi } from '@/lib/aiBookingGateway';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const result = await searchDoctorsForAi({
    query: searchParams.get('q') || searchParams.get('query') || undefined,
    city: searchParams.get('city') || undefined,
    specialty: searchParams.get('specialty') || undefined,
    availableOn: searchParams.get('availableOn') || searchParams.get('date') || undefined,
    limit: searchParams.get('limit') ? Number(searchParams.get('limit')) : 12,
  });

  return Response.json(result, {
    status: 200,
    headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' },
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const result = await searchDoctorsForAi({
    query: typeof body?.query === 'string' ? body.query : typeof body?.q === 'string' ? body.q : undefined,
    city: typeof body?.city === 'string' ? body.city : undefined,
    specialty: typeof body?.specialty === 'string' ? body.specialty : undefined,
    availableOn: typeof body?.availableOn === 'string' ? body.availableOn : undefined,
    limit: typeof body?.limit === 'number' ? body.limit : 12,
  });

  return Response.json(result, {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}
