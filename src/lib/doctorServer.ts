/**
 * Server-side data fetchers for FlashMed SEO pages & SSR directory.
 * Runs exclusively on the server (Server Components / Route Handlers)
 * with Next.js ISR revalidation so high crawl + traffic bursts hit edge cache.
 */

import { BACKEND } from './proxy';
import type { DoctorClinicOption, DoctorPublicProfile, DoctorSummary } from './doctorTypes';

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
  revalidateSeconds = 60,
): Promise<{ doctor: DoctorPublicProfile | null; clinics: DoctorClinicOption[] }> {
  const cleanId = String(id || '').trim();
  if (!cleanId || !ID_RE.test(cleanId)) {
    return { doctor: null, clinics: [] };
  }

  try {
    // Query rich public profile + multi-clinic siblings in parallel
    const [profileRes, clinicsRes] = await Promise.all([
      fetch(`${BACKEND}/api/public/profile/doctor/${encodeURIComponent(cleanId)}`, {
        next: { revalidate: revalidateSeconds },
        headers: { Accept: 'application/json', 'X-Forwarded-From': 'flashmed-web-ssr' },
      }),
      fetch(`${BACKEND}/api/public/profile/doctor/${encodeURIComponent(cleanId)}/clinics`, {
        next: { revalidate: revalidateSeconds },
        headers: { Accept: 'application/json', 'X-Forwarded-From': 'flashmed-web-ssr' },
      }).catch(() => null),
    ]);

    let doctor: DoctorPublicProfile | null = null;
    if (profileRes.ok) {
      const json = await profileRes.json().catch(() => null);
      if (json?.doctor) doctor = json.doctor;
    }

    // Fallback to /api/doctors?id=:id or /api/doctors/:id if public profile didn't resolve (e.g. 429 burst)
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

      // Secondary fallback via full cached SSR doctor directory if single query was rate-limited
      if (!doctor) {
        const all = await fetchAllDoctorsSSR(300);
        const match = all.find((d) => d.id === cleanId);
        if (match) doctor = match;
      }
    }

    let clinics: DoctorClinicOption[] = [];
    if (clinicsRes?.ok) {
      const json = await clinicsRes.json().catch(() => null);
      if (Array.isArray(json?.clinics)) clinics = json.clinics;
    }

    return { doctor, clinics };
  } catch {
    return { doctor: null, clinics: [] };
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
