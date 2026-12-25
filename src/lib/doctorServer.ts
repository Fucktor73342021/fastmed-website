/**
 * Server-side data fetchers for FlashMed SEO & AI/GEO pages.
 * Runs exclusively on the server (Server Components / Route Handlers)
 * with Next.js ISR revalidation so crawl bursts hit edge cache without overloading DB.
 */

import { BACKEND } from './proxy';
import { getTodayIST, type CalendarDateEntry, type DoctorClinicOption, type DoctorPublicProfile, type DoctorSummary, type SlotEntry } from './doctorTypes';
import { mergeSiblingClinics } from './doctorAiNarrative';

const ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export async function fetchAllDoctorsSSR(revalidateSeconds = 300): Promise<DoctorSummary[]> {
  try {
    const res = await fetch(`${BACKEND}/api/doctors?noRadius=1`, {
      next: { revalidate: revalidateSeconds },
      headers: { Accept: 'application/json', 'X-Forwarded-From': 'flashmed-web-ssr' },
    });
    if (!res.ok) return [];
    const data = await res.json().catch(() => null);
    return Array.isArray(data?.doctors) ? data.doctors : [];
  } catch {
    return [];
  }
}

export async function fetchDoctorProfileSSR(
  id: string,
  revalidateSeconds = 120,
): Promise<{
  doctor: DoctorPublicProfile | null;
  clinics: DoctorClinicOption[];
  upcomingDates: CalendarDateEntry[];
  nextDateSlots: SlotEntry[];
}> {
  const cleanId = String(id || '').trim();
  if (!cleanId || !ID_RE.test(cleanId)) {
    return { doctor: null, clinics: [], upcomingDates: [], nextDateSlots: [] };
  }

  try {
    const today = getTodayIST();

    // Parallel SSR fetches (all edge/ISR cached so Googlebot & AI bots receive live schedule facts)
    const [profileRes, clinicsRes, calendarRes, allDoctors] = await Promise.all([
      fetch(`${BACKEND}/api/public/profile/doctor/${encodeURIComponent(cleanId)}`, {
        next: { revalidate: revalidateSeconds },
        headers: { Accept: 'application/json', 'X-Forwarded-From': 'flashmed-web-ssr' },
      }),
      fetch(`${BACKEND}/api/public/profile/doctor/${encodeURIComponent(cleanId)}/clinics`, {
        next: { revalidate: revalidateSeconds },
        headers: { Accept: 'application/json', 'X-Forwarded-From': 'flashmed-web-ssr' },
      }).catch(() => null),
      fetch(`${BACKEND}/api/doctors/calendar/${encodeURIComponent(cleanId)}?from=${today}&days=14`, {
        next: { revalidate: revalidateSeconds },
        headers: { Accept: 'application/json', 'X-Forwarded-From': 'flashmed-web-ssr' },
      }).catch(() => null),
      fetchAllDoctorsSSR(300),
    ]);

    let doctor: DoctorPublicProfile | null = null;
    if (profileRes.ok) {
      const json = await profileRes.json().catch(() => null);
      if (json?.doctor) doctor = json.doctor;
    }

    // Fallback cleanly if public profile endpoint returned transient 429/5xx
    if (!doctor && profileRes.status !== 404) {
      const listSingleRes = await fetch(`${BACKEND}/api/doctors?id=${encodeURIComponent(cleanId)}`, {
        next: { revalidate: revalidateSeconds },
        headers: { Accept: 'application/json', 'X-Forwarded-From': 'flashmed-web-ssr' },
      }).catch(() => null);
      if (listSingleRes?.ok) {
        const json = await listSingleRes.json().catch(() => null);
        if (Array.isArray(json?.doctors) && json.doctors[0]) {
          doctor = json.doctors[0];
        }
      }
      if (!doctor) {
        const match = allDoctors.find((d) => d.id === cleanId);
        if (match) doctor = match;
      }
    }

    if (!doctor) {
      return { doctor: null, clinics: [], upcomingDates: [], nextDateSlots: [] };
    }

    let apiClinics: DoctorClinicOption[] = [];
    if (clinicsRes?.ok) {
      const json = await clinicsRes.json().catch(() => null);
      if (Array.isArray(json?.clinics)) apiClinics = json.clinics;
    }
    const clinics = mergeSiblingClinics(doctor, apiClinics, allDoctors);

    let upcomingDates: CalendarDateEntry[] = [];
    if (calendarRes?.ok) {
      const calJson = await calendarRes.json().catch(() => null);
      if (Array.isArray(calJson?.dates)) upcomingDates = calJson.dates;
    }

    // Fetch live slots for the earliest open date so SSR HTML proves verified real-time slot times
    let nextDateSlots: SlotEntry[] = [];
    const firstAvailableDate = upcomingDates.find((d) => d.status === 'available')?.date;
    if (firstAvailableDate) {
      const slotsRes = await fetch(
        `${BACKEND}/api/slots/${encodeURIComponent(cleanId)}/available?date=${encodeURIComponent(firstAvailableDate)}`,
        {
          next: { revalidate: revalidateSeconds },
          headers: { Accept: 'application/json', 'X-Forwarded-From': 'flashmed-web-ssr' },
        },
      ).catch(() => null);
      if (slotsRes?.ok) {
        const slotsJson = await slotsRes.json().catch(() => null);
        if (Array.isArray(slotsJson?.slots)) nextDateSlots = slotsJson.slots;
      }
    }

    return { doctor, clinics, upcomingDates, nextDateSlots };
  } catch {
    return { doctor: null, clinics: [], upcomingDates: [], nextDateSlots: [] };
  }
}

export async function fetchClinicProfileSSR(uid: string, revalidateSeconds = 120) {
  const cleanUid = String(uid || '').trim();
  if (!cleanUid || !ID_RE.test(cleanUid)) return null;
  try {
    const res = await fetch(`${BACKEND}/api/public/profile/clinic/${encodeURIComponent(cleanUid)}`, {
      next: { revalidate: revalidateSeconds },
      headers: { Accept: 'application/json', 'X-Forwarded-From': 'flashmed-web-ssr' },
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    return data?.clinic || data || null;
  } catch {
    return null;
  }
}
