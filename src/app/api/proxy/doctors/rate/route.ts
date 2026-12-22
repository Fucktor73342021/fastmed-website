import { NextRequest } from 'next/server';
import { proxyToBackend, extractToken, jsonError, forwardJson } from '@/lib/proxy';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    const token = extractToken(req);
    if (!token) return jsonError('Unauthorized', 401);

    const body = await req.json().catch(() => ({}));
    const bookingId = String(body?.bookingId || '').trim();
    const doctorId = String(body?.doctorId || '').trim();
    const rating = Number(body?.rating);

    if (!bookingId || !doctorId) {
      return jsonError('bookingId and doctorId are required', 400);
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return jsonError('Rating must be between 1 and 5 stars', 400);
    }

    const upstream = await proxyToBackend({
      path: '/api/doctors/rate',
      method: 'POST',
      token,
      body: {
        bookingId,
        doctorId,
        rating,
        review: body?.review ? String(body.review).trim().slice(0, 1000) : undefined,
      },
    });

    return forwardJson(upstream, 'Failed to submit rating');
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') return jsonError('Request timed out', 504);
    return jsonError('Internal server error', 500);
  }
}
