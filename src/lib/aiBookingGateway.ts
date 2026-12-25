/**
 * FlashMed AI-Only Booking Gateway Library (2026)
 * Powers autonomous AI assistants:
 *   Alexa, Apple Siri, OpenAI (ChatGPT / Sky), Gemini / Antigravity, Meta AI (Muse), MCP.
 *
 * Separate from human OTP/signup workflows: validates live schedule, enforces
 * edge + backend anti-spam limits, signs HMAC bridge headers, and proxies
 * mutations atomically to backend /api/ai-booking/*.
 */

import crypto from 'crypto';
import { BACKEND } from './proxy';
import { fetchAllDoctorsSSR, fetchDoctorProfileSSR } from './doctorServer';
import {
  extractDoctorCityNames,
  getDoctorPrimaryCity,
  matchesDoctorCitySlug,
  matchesDoctorSpecialtySlug,
  slugifySeo,
} from './doctorTaxonomy';
import { getDoctorFeeInfo, type DoctorSummary } from './doctorTypes';

const BASE_URL = 'https://flashmed.in';

const FAKE_PHONE_SET = new Set([
  '9999999999',
  '9888888888',
  '9876543210',
  '9876500000',
  '9012345678',
  '9000000000',
  '9123456789',
  '8888888888',
  '8765432109',
  '7777777777',
  '6666666666',
]);

export function normalizeIndianPhone(raw: unknown): { ok: true; phone10: string } | { ok: false; error: string; code: string } {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 13 && digits.startsWith('091')) digits = digits.slice(3);
  else if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);

  if (!/^[6-9]\d{9}$/.test(digits)) {
    return {
      ok: false,
      code: 'INVALID_PHONE',
      error: 'patientPhone must be a valid 10-digit Indian mobile number starting with 6-9.',
    };
  }
  if (FAKE_PHONE_SET.has(digits) || /(\d)\1{7,}/.test(digits)) {
    return {
      ok: false,
      code: 'SPAM_PHONE_BLOCKED',
      error: 'Synthetic or repetitive test phone numbers are blocked.',
    };
  }
  return { ok: true, phone10: digits };
}

export function validateAiPatientName(raw: unknown): { ok: true; name: string } | { ok: false; error: string; code: string } {
  const clean = String(raw || '').replace(/\s+/g, ' ').trim();
  if (clean.length < 2 || clean.length > 80) {
    return { ok: false, code: 'INVALID_PATIENT_NAME', error: 'patientName must be 2 to 80 characters.' };
  }
  if (/https?:\/\/|www\.|<|>|\.(com|in|net|org|io)\b/i.test(clean)) {
    return { ok: false, code: 'SPAM_NAME_BLOCKED', error: 'patientName cannot contain URLs or HTML.' };
  }
  if (/^(test|asdf|qwerty|spam|bot|fake|demo|null|undefined|unknown)$/i.test(clean)) {
    return { ok: false, code: 'SPAM_NAME_BLOCKED', error: 'Please provide the real patient full name.' };
  }
  if (/(.)\1{4,}/i.test(clean) || /\d{3,}/.test(clean)) {
    return { ok: false, code: 'SPAM_NAME_BLOCKED', error: 'patientName contains invalid repeated characters or digits.' };
  }
  return { ok: true, name: clean };
}

export function getBridgeSecret(): string {
  return String(
    process.env.FLASHMED_AI_BRIDGE_SECRET ||
    process.env.AI_BOOKING_BRIDGE_SECRET ||
    '',
  ).trim();
}

export function signAiBridgeHeaders(
  method: string,
  pathWithQuery: string,
  rawBody: string,
  extraHeaders?: Record<string, string>,
): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Forwarded-From': 'flashmed-web-ai',
    ...(rawBody ? { 'Content-Type': 'application/json' } : {}),
    ...(extraHeaders || {}),
  };

  const bridgeSecret = getBridgeSecret();
  if (bridgeSecret) {
    const ts = String(Date.now());
    const sig = crypto
      .createHmac('sha256', bridgeSecret)
      .update(`${ts}.${method.toUpperCase()}.${pathWithQuery}.${rawBody}`)
      .digest('hex');
    headers['X-FlashMed-AI-Timestamp'] = ts;
    headers['X-FlashMed-AI-Bridge'] = sig;
  }

  return headers;
}

export function extractIncomingAiHeaders(reqHeaders: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  const partnerKey = reqHeaders.get('x-flashmed-ai-key');
  if (partnerKey) out['X-FlashMed-AI-Key'] = partnerKey;

  const auth = reqHeaders.get('authorization');
  if (auth && auth.startsWith('Bearer fmai_live_')) {
    out['Authorization'] = auth;
  }

  const platform = reqHeaders.get('x-ai-platform');
  if (platform) out['X-AI-Platform'] = platform;

  const idem = reqHeaders.get('x-idempotency-key');
  if (idem) out['X-Idempotency-Key'] = idem;

  const fwd = reqHeaders.get('x-forwarded-for');
  if (fwd) out['X-Forwarded-For'] = fwd;

  return out;
}

export async function callBackendAiBooking(
  backendPath: string,
  opts: {
    method: 'GET' | 'POST' | 'DELETE';
    body?: unknown;
    incomingHeaders?: Headers;
    fallbackDoctorId?: string;
  },
): Promise<{ status: number; data: Record<string, unknown> }> {
  const rawBody =
    opts.body !== undefined && opts.method !== 'GET' ? JSON.stringify(opts.body) : '';
  const extra = opts.incomingHeaders ? extractIncomingAiHeaders(opts.incomingHeaders) : {};
  const headers = signAiBridgeHeaders(opts.method, backendPath, rawBody, extra);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);

  try {
    const res = await fetch(`${BACKEND}${backendPath}`, {
      method: opts.method,
      headers,
      body: rawBody || undefined,
      signal: controller.signal,
      cache: 'no-store',
    });

    const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;

    if (res.status === 404 && (!data || data.code === 'NOT_FOUND')) {
      return {
        status: 503,
        data: {
          success: false,
          code: 'BACKEND_AI_ROUTE_NOT_DEPLOYED',
          error:
            'The direct AI booking endpoint on api.flashmed.in is pending deployment. Use the instant web booking link below in the meantime.',
          ...(opts.fallbackDoctorId
            ? { fallbackBookingUrl: `${BASE_URL}/book/d/${encodeURIComponent(opts.fallbackDoctorId)}?autobook=1` }
            : {}),
        },
      };
    }

    return {
      status: res.status,
      data: data || { success: false, code: 'UPSTREAM_ERROR', error: 'Unexpected response from FlashMed booking backend.' },
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { status: 504, data: { success: false, code: 'TIMEOUT', error: 'Booking request timed out.' } };
    }
    return { status: 502, data: { success: false, code: 'BAD_GATEWAY', error: 'Unable to reach FlashMed booking backend.' } };
  } finally {
    clearTimeout(timer);
  }
}

export async function searchDoctorsForAi(params: {
  query?: string;
  city?: string;
  specialty?: string;
  availableOn?: string;
  limit?: number;
}) {
  const limit = Math.min(Math.max(1, Number(params.limit) || 12), 40);
  let pool: DoctorSummary[] = [];

  if (params.availableOn && /^\d{4}-\d{2}-\d{2}$/.test(params.availableOn)) {
    const res = await fetch(
      `${BACKEND}/api/doctors/available-on?date=${encodeURIComponent(params.availableOn)}&limit=100`,
      { headers: { Accept: 'application/json', 'X-Forwarded-From': 'flashmed-web-ai' }, cache: 'no-store' },
    ).catch(() => null);
    if (res?.ok) {
      const json = await res.json().catch(() => null);
      if (Array.isArray(json?.doctors)) pool = json.doctors;
    }
  }

  if (pool.length === 0) {
    pool = await fetchAllDoctorsSSR(120);
  }

  const citySlug = params.city ? slugifySeo(params.city) : '';
  const specSlug = params.specialty ? slugifySeo(params.specialty) : '';
  const qTokens = String(params.query || '')
    .toLowerCase()
    .replace(/\b(dr\.?|doctor|book|appointment|in|near|at)\b/g, ' ')
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);

  const scored: { doc: DoctorSummary; score: number }[] = [];
  for (const doc of pool) {
    if (citySlug && !matchesDoctorCitySlug(doc, citySlug)) continue;
    if (specSlug && !matchesDoctorSpecialtySlug(doc, specSlug)) continue;

    const hay = [
      doc.name,
      doc.specialty,
      ...(Array.isArray(doc.specialties) ? doc.specialties : []),
      doc.qualifications,
      doc.clinicName,
      doc.facilityName,
      doc.facilityAddress,
      doc.address,
      doc.doctorCode,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    if (qTokens.length > 0 && !qTokens.every((t) => hay.includes(t))) {
      continue;
    }

    let score = 0;
    const nameLow = String(doc.name || '').toLowerCase();
    for (const t of qTokens) {
      if (nameLow.includes(t)) score += 10;
      else if (hay.includes(t)) score += 3;
    }
    if (doc.available !== false) score += 2;
    scored.push({ doc, score });
  }

  scored.sort((a, b) => b.score - a.score);

  const results = scored.slice(0, limit).map(({ doc }) => {
    const fee = getDoctorFeeInfo(doc);
    const city = getDoctorPrimaryCity(doc);
    const cities = extractDoctorCityNames(doc);
    return {
      doctorId: doc.id,
      name: doc.name,
      specialty: doc.specialty || 'General Physician',
      qualifications: doc.qualifications || null,
      experienceYears: doc.experience ?? null,
      clinicName: doc.clinicName || doc.facilityName || 'Partner Clinic',
      city: city || cities[0] || null,
      address: doc.facilityAddress || doc.address || null,
      consultationFee: fee.totalFee,
      amountDueOnline: fee.dueNow,
      bookingMode: fee.mode,
      feeSummary: fee.badge,
      doctorCode: doc.doctorCode || null,
      profileUrl: `${BASE_URL}/doctors/${encodeURIComponent(doc.id)}`,
      qrAutoBookUrl: `${BASE_URL}/book/d/${encodeURIComponent(doc.id)}?autobook=1`,
    };
  });

  return {
    success: true,
    totalMatched: scored.length,
    count: results.length,
    doctors: results,
  };
}

export async function getDoctorAvailabilityForAi(doctorId: string, requestedDate?: string) {
  const cleanId = String(doctorId || '').trim();
  if (!cleanId) {
    return { success: false, code: 'MISSING_DOCTOR_ID', error: 'doctorId is required.' };
  }

  const { doctor, clinics, upcomingDates, nextDateSlots } = await fetchDoctorProfileSSR(cleanId, 30);
  if (!doctor) {
    return { success: false, code: 'DOCTOR_NOT_FOUND', error: 'Doctor not found or inactive.' };
  }

  const openDates = upcomingDates.filter((d) => d.status === 'available');
  const targetDate =
    requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)
      ? requestedDate
      : openDates[0]?.date || '';

  let slots = nextDateSlots;
  if (targetDate && targetDate !== openDates[0]?.date) {
    const res = await fetch(
      `${BACKEND}/api/slots/${encodeURIComponent(cleanId)}/available?date=${encodeURIComponent(targetDate)}`,
      { headers: { Accept: 'application/json', 'X-Forwarded-From': 'flashmed-web-ai' }, cache: 'no-store' },
    ).catch(() => null);
    if (res?.ok) {
      const json = await res.json().catch(() => null);
      slots = Array.isArray(json?.slots) ? json.slots : [];
    }
  }

  const fee = getDoctorFeeInfo(doctor);
  const availableSlots = slots.filter((s) => s.available);

  return {
    success: true,
    doctor: {
      doctorId: doctor.id,
      name: doctor.name,
      specialty: doctor.specialty || 'General Physician',
      qualifications: doctor.qualifications || null,
      clinicName: doctor.clinic?.name || doctor.clinicName || doctor.facilityName || 'Partner Clinic',
      city: getDoctorPrimaryCity(doctor) || null,
      address: doctor.facilityAddress || doctor.address || null,
      consultationFee: fee.totalFee,
      amountDueOnline: fee.dueNow,
      bookingMode: fee.mode,
      feeSummary: fee.badge,
      profileUrl: `${BASE_URL}/doctors/${encodeURIComponent(doctor.id)}`,
    },
    clinics: clinics.map((c) => ({
      doctorId: c.doctorId,
      clinicName: c.clinicName || 'Partner Clinic',
      clinicAddress: c.clinicAddress || null,
      consultationFee: c.consultationFee ?? 0,
      bookingMode: c.bookingMode || 'free',
    })),
    openDates: openDates.map((d) => ({
      date: d.date,
      availableCount: d.availableCount ?? d.slotCount ?? null,
    })),
    selectedDate: targetDate || null,
    availableSlots: availableSlots.map((s) => ({
      slotNumber: s.slotNumber,
      time: s.time,
      label: s.label,
    })),
    nextStepHint:
      availableSlots.length > 0 && targetDate
        ? 'Call create_ai_booking_intent (or POST /api/ai/intent) with doctorId, slotDate, and an open slot time, ask user to confirm patientName & 10-digit patientPhone, then call confirm_ai_booking (or POST /api/ai/book).'
        : 'No upcoming open dates published on this clinic entry right now; check sibling clinics or try another date.',
  };
}
