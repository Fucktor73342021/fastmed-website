/**
 * Deterministic SEO Taxonomy Engine for FlashMed Doctors
 * Extracts clean city/town/locality hubs and normalized medical specialties
 * across all active doctors in PostgreSQL via fetchAllDoctorsSSR().
 */

import type { DoctorPublicProfile, DoctorSummary } from './doctorTypes';

export const FLASHMED_ANDROID_APP_URL =
  'https://play.google.com/store/apps/details?id=in.flashmed.app';

export interface CityEntry {
  slug: string;
  name: string;
  count: number;
}

export interface SpecialtyEntry {
  slug: string;
  name: string;
  count: number;
}

export interface CitySpecialtyPair {
  citySlug: string;
  cityName: string;
  specialtySlug: string;
  specialtyName: string;
  count: number;
}

const NOISE_TOKEN_RE =
  /\b(holding|no\.?|road|rd|street|st|lane|gali|near|beside|behind|above|below|opposite|opp|market|complex|plaza|tower|building|toll|booth|floor|block|plot|pin|store|stores|storea|nursing|hospital|hospitals|clinic|clinics|centre|center|medical|stand|station|police|lines|municipality|nh\s*\d+|chamber|appartment|apartment|sector|phase|flat)\b/i;

const ALIAS_CITY_MAP: Record<string, string> = {
  dhulian: 'Dhuliyan',
  dhuliyan: 'Dhuliyan',
  shibmandir: 'Shivmandir',
  shivmandir: 'Shivmandir',
  'shiv mandir': 'Shivmandir',
  samserganj: 'Samserganj',
  shamsherganj: 'Samserganj',
  jangipur: 'Jangipur',
  raghunathganj: 'Raghunathganj',
  murshidabad: 'Murshidabad',
  berhampore: 'Berhampore',
  baharampur: 'Berhampore',
  farakka: 'Farakka',
  aurangabad: 'Aurangabad',
  suti: 'Suti',
  dafahat: 'Dafahat',
  kolkata: 'Kolkata',
  calcutta: 'Kolkata',
  malda: 'Malda',
  maldah: 'Malda',
  mokdumpur: 'Mokdumpur',
  mokdampur: 'Mokdumpur',
  alinagar: 'Alinagar',
  phoolbagan: 'Phoolbagan',
  kankurgachi: 'Kankurgachi',
  kadapara: 'Kadapara',
  basudebpur: 'Basudebpur',
};

const SPECIALTY_ALIAS_GROUPS: Record<string, string[]> = {
  'orthopedic': ['orthopaedic surgeon', 'orthopedic', 'orthopaedic'],
  'orthopaedic-surgeon': ['orthopaedic surgeon', 'orthopedic', 'orthopaedic'],
  'gynecologist': ['gynaecologist', 'gynecologist', 'obstetrics', 'obgyn'],
  'gynaecologist': ['gynaecologist', 'gynecologist', 'obstetrics', 'obgyn'],
  'pediatrician': ['paediatrician', 'pediatrician', 'child specialist'],
  'paediatrician': ['paediatrician', 'pediatrician', 'child specialist'],
  'ent-specialist': ['ent specialist', 'ent', 'ear nose throat'],
  'general-physician': ['general physician', 'general medicine', 'internal medicine', 'specialist physician'],
  'dentist': ['dentist', 'dental', 'dental surgeon'],
  'dietician': ['dietician', 'dietitian'],
  'dietitian': ['dietician', 'dietitian'],
  'cardiologist': ['cardiologist', 'cardio', 'heart'],
  'dermatologist': ['dermatologist', 'skin'],
  'psychiatrist': ['psychiatrist', 'mental health'],
  'neurologist': ['neurologist', 'neuro'],
  'ophthalmologist': ['ophthalmologist', 'eye surgery', 'eye'],
  'gastroenterologist': ['gastroenterologist', 'g i surgery'],
  'pulmonologist': ['pulmonologist', 'chest and allery', 'chest'],
  'physiotherapist': ['physiotherapist', 'physiotherapy'],
};

export function slugifySeo(input: string): string {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function deslugifySeo(slug: string): string {
  return String(slug || '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function cleanLocationSegment(raw: string): string | null {
  let s = raw
    .replace(/\(\s*nh[^)]*\)/gi, '')
    .replace(/\bdist\.?\s*[-:]?\s*/gi, '')
    .replace(/\bp\.?\s*o\.?\s*[-:]?\s*/gi, '')
    .replace(/\bp\.?\s*s\.?\s*[-:]?\s*/gi, '')
    .replace(/\bpin\.?\s*[-:]?\s*/gi, '')
    .replace(/\b\d{6}\b/g, '')
    .trim();

  if (!s || s.length < 3 || s.length > 28) return null;
  if (/^\d+$/.test(s)) return null;
  if (NOISE_TOKEN_RE.test(s)) return null;
  // Ignore multi-word street chunks with digits like "Holding No. 797/661"
  if (/\d/.test(s)) return null;

  const low = s.toLowerCase();
  if (low === 'west bengal' || low === 'india' || low === 'old dackbenglow') return null;

  if (ALIAS_CITY_MAP[low]) {
    s = ALIAS_CITY_MAP[low];
  } else {
    s = s.replace(/\s+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return s;
}

export function extractDoctorCityNames(doc: DoctorSummary | DoctorPublicProfile): string[] {
  const found = new Map<string, string>();
  const addName = (candidate: string | null | undefined) => {
    if (!candidate) return;
    const cleaned = cleanLocationSegment(candidate);
    if (!cleaned) return;
    const slug = slugifySeo(cleaned);
    if (slug && !found.has(slug)) {
      found.set(slug, cleaned);
    }
  };

  const loc = (doc as DoctorPublicProfile).location;
  if (loc) {
    addName(loc.city);
    addName(loc.district);
    addName(loc.locality);
    if (loc.address) {
      for (const seg of String(loc.address).split(',')) addName(seg);
    }
  }

  const addr = String(doc.facilityAddress || doc.address || '');
  if (addr) {
    for (const seg of addr.split(',')) {
      addName(seg);
    }
    // Check known multi-town highway/road prefixes (e.g. "Raghunathganj-Jangipur Road")
    const lowAddr = addr.toLowerCase();
    for (const [aliasKey, canonical] of Object.entries(ALIAS_CITY_MAP)) {
      if (lowAddr.includes(aliasKey)) {
        const slug = slugifySeo(canonical);
        if (!found.has(slug)) found.set(slug, canonical);
      }
    }
  }

  return Array.from(found.values());
}

export function getDoctorPrimaryCity(doc: DoctorSummary | DoctorPublicProfile): string {
  const loc = (doc as DoctorPublicProfile).location;
  if (loc?.city) return cleanLocationSegment(loc.city) || loc.city;
  if (loc?.district) return cleanLocationSegment(loc.district) || loc.district;
  const extracted = extractDoctorCityNames(doc);
  return extracted[0] || '';
}

export function matchesDoctorCitySlug(doc: DoctorSummary | DoctorPublicProfile, citySlug: string): boolean {
  const targetSlug = slugifySeo(citySlug);
  if (!targetSlug) return false;
  const canonicalAlias = ALIAS_CITY_MAP[targetSlug];
  const canonicalSlug = canonicalAlias ? slugifySeo(canonicalAlias) : targetSlug;

  const cities = extractDoctorCityNames(doc);
  if (cities.some((c) => slugifySeo(c) === canonicalSlug || slugifySeo(c) === targetSlug)) {
    return true;
  }

  // Fallback substring check in address/clinic text
  const text = [
    doc.facilityAddress,
    doc.address,
    doc.clinicName,
    doc.facilityName,
    (doc as DoctorPublicProfile).location?.city,
    (doc as DoctorPublicProfile).location?.district,
    (doc as DoctorPublicProfile).location?.locality,
    (doc as DoctorPublicProfile).location?.address,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const needle = (canonicalAlias || targetSlug.replace(/-/g, ' ')).toLowerCase();
  return needle.length >= 3 && text.includes(needle);
}

export function matchesDoctorSpecialtySlug(doc: DoctorSummary | DoctorPublicProfile, specSlug: string): boolean {
  const cleanSlug = slugifySeo(specSlug);
  if (!cleanSlug || cleanSlug === 'all') return true;

  const haystack = [
    doc.specialty,
    ...(Array.isArray(doc.specialties) ? doc.specialties : []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (!haystack) return false;
  if (slugifySeo(String(doc.specialty || '')) === cleanSlug) return true;

  const aliases = SPECIALTY_ALIAS_GROUPS[cleanSlug] || [cleanSlug.replace(/-/g, ' ')];
  return aliases.some((a) => haystack.includes(a));
}

export function buildDoctorTaxonomy(doctors: DoctorSummary[]) {
  const cityCounts = new Map<string, CityEntry>();
  const specCounts = new Map<string, SpecialtyEntry>();
  const pairCounts = new Map<string, CitySpecialtyPair>();

  for (const doc of doctors) {
    const rawSpec = String(doc.specialty || '').trim();
    const specSlug = slugifySeo(rawSpec);
    const specName = rawSpec || 'General Physician';
    if (specSlug) {
      const prev = specCounts.get(specSlug);
      specCounts.set(specSlug, {
        slug: specSlug,
        name: prev?.name || specName,
        count: (prev?.count || 0) + 1,
      });
    }

    const cities = extractDoctorCityNames(doc);
    for (const cityName of cities) {
      const citySlug = slugifySeo(cityName);
      if (!citySlug) continue;
      const prevCity = cityCounts.get(citySlug);
      cityCounts.set(citySlug, {
        slug: citySlug,
        name: prevCity?.name || cityName,
        count: (prevCity?.count || 0) + 1,
      });

      if (specSlug) {
        const pairKey = `${citySlug}::${specSlug}`;
        const prevPair = pairCounts.get(pairKey);
        pairCounts.set(pairKey, {
          citySlug,
          cityName: prevCity?.name || cityName,
          specialtySlug: specSlug,
          specialtyName: specName,
          count: (prevPair?.count || 0) + 1,
        });
      }
    }
  }

  return {
    cities: Array.from(cityCounts.values()).sort((a, b) => b.count - a.count),
    specialties: Array.from(specCounts.values()).sort((a, b) => b.count - a.count),
    citySpecialtyPairs: Array.from(pairCounts.values()).sort((a, b) => b.count - a.count),
  };
}
