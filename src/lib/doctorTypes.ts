/**
 * Shared Doctor & Appointment Domain Types and Pure Utilities
 * Exact 1:1 parity with flashmed-patient-app:
 *  - doctorFeeUtils.js (booking modes: free / partial ₹99 / full / online vs offline)
 *  - ClinicBookingConsentService.js (CLINIC_PARTNER_BOOKING_AUTH, v2026-12-clinic-partner-v1)
 *  - useDoctorSearch.ts (SYMPTOM_INTENT_MAP + Doctor Code ABCD123456)
 *  - OrderTracking.js (status normalization & queue status)
 */

export type BookingMode = 'free' | 'partial' | 'full';
export type ConsultationMode = 'online' | 'offline' | 'both';

export interface DoctorLocation {
  address?: string | null;
  locality?: string | null;
  city?: string | null;
  district?: string | null;
  state?: string | null;
  pinCode?: string | null;
}

export interface DoctorClinicMeta {
  name?: string | null;
  phone?: string | null;
  hours?: string | null;
  days?: string | null;
  facilityPhotoUrl?: string | null;
}

export interface DoctorReview {
  rating: number;
  review?: string | null;
  reviewerName?: string | null;
  createdAt?: string | null;
}

export interface DoctorSummary {
  id: string;
  name: string;
  specialty?: string | null;
  specialties?: string[] | null;
  clinicName?: string | null;
  facilityName?: string | null;
  facilityAddress?: string | null;
  address?: string | null;
  facilityUid?: string | null;
  qualifications?: string | null;
  experience?: number | null;
  consultationFee?: number | null;
  bookingMode?: string | null;
  amountDue?: number | null;
  consultationMode?: ConsultationMode | string | null;
  onlineFee?: number | null;
  offlineFee?: number | null;
  preferredMode?: string | null;
  available?: boolean;
  active?: boolean;
  rating?: number | null;
  ratingCount?: number | null;
  photoUrl?: string | null;
  photos?: string[] | null;
  facilityPhotoUrl?: string | null;
  facilityCoordinates?: { lat: number; lng: number } | null;
  distanceKm?: number | null;
  doctorCode?: string | null;
  about?: string | null;
  isAiPromoted?: boolean;
  availableSlots?: number | null;
  totalSlots?: number | null;
}

export interface DoctorPublicProfile extends DoctorSummary {
  location?: DoctorLocation | null;
  clinic?: DoctorClinicMeta | null;
  reviews?: DoctorReview[];
  shareUrl?: string | null;
}

export interface DoctorClinicOption {
  doctorId: string;
  clinicName?: string | null;
  clinicAddress?: string | null;
  facilityUid?: string | null;
  bookingMode?: string | null;
  amountDue?: number | null;
  consultationFee?: number | null;
  available?: boolean;
}

export interface CalendarDateEntry {
  date: string; // YYYY-MM-DD
  status: 'available' | 'full' | 'unavailable';
  slotCount?: number;
  bookedCount?: number;
  availableCount?: number;
  isClosedToday?: boolean;
  isHoliday?: boolean;
}

export interface SlotEntry {
  slotNumber: number;
  time: string;
  label: string;
  available: boolean;
  serialPreview: number | null;
}

export interface DoctorSessionState {
  active: boolean;
  currentToken: number;
  avgMinsPerPatient: number;
  lateNote?: string;
  startedAt?: string | null;
  etaMinutes?: number | null;
  etaDisplay?: string | null;
}

export interface DoctorBookingRecord {
  id: string;
  firestoreId?: string | null;
  firestoreDocId?: string | null;
  postgresBookingId?: string | null;
  doctorId: string;
  doctorName?: string | null;
  specialty?: string | null;
  clinicName?: string | null;
  facilityUid?: string | null;
  slotDate?: string | null;
  slotTime?: string | null;
  status: string;
  bookingMode?: string | null;
  consultationMode?: string | null;
  consultationFee?: number | null;
  amountPaid?: number | null;
  amountDueAtClinic?: number | null;
  serialNumber?: number | null;
  provisionalSerial?: number | null;
  patientName?: string | null;
  patientPhone?: string | null;
  patientAge?: number | null;
  patientSex?: string | null;
  note?: string | null;
  symptoms?: string | null;
  customerRated?: boolean;
  createdAt?: unknown;
  paidAt?: string | null;
}

export interface QueueStatusResponse {
  success: boolean;
  bookingId?: string;
  doctorId?: string;
  doctorName?: string;
  clinicName?: string;
  slotDate?: string;
  slotTime?: string;
  serialNumber?: number | null;
  provisionalSerial?: number | null;
  currentToken?: number;
  sessionActive?: boolean;
  isOnBreak?: boolean;
  clinicClosedToday?: boolean;
  doctorLateNote?: string | null;
  patientsAhead?: number | null;
  approxWaitMins?: number | null;
  estimatedCallTime?: string | null;
  avgMinsPerPatient?: number;
  totalBookedToday?: number;
  status?: string;
}

/* ── Consent constants (exact match with ClinicBookingConsentService.js) ── */
export const CLINIC_PARTNER_CONSENT_TYPE = 'CLINIC_PARTNER_BOOKING_AUTH';
export const CLINIC_PARTNER_CONSENT_VERSION = '2026-12-clinic-partner-v1';

export function isPartneredMode(bookingMode?: string | null): boolean {
  return String(bookingMode || 'free').toLowerCase() !== 'free';
}

/* ── Fee utilities (exact match with mobile/src/utils/doctorFeeUtils.js) ── */
export function formatFee(amount: unknown): string {
  const n = Math.round(Number(amount) || 0);
  return `₹${n.toLocaleString('en-IN')}`;
}

export function getDoctorFeeInfo(doc?: {
  bookingMode?: string | null;
  consultationFee?: number | null;
  amountDue?: number | null;
} | null) {
  const fee = Math.round(Number(doc?.consultationFee) || 0);
  const mode = String(doc?.bookingMode || 'free').toLowerCase() as BookingMode;

  if (mode === 'partial') {
    const dueNow = Math.round(Number(doc?.amountDue) || 99);
    const balanceAtClinic = Math.max(0, fee - dueNow);
    const sublabel = balanceAtClinic > 0
      ? `Pay ${formatFee(dueNow)} online · ${formatFee(balanceAtClinic)} at clinic`
      : `Pay ${formatFee(dueNow)} online to confirm`;
    return {
      mode: 'partial' as const,
      isFree: false,
      dueNow,
      totalFee: fee,
      balanceAtClinic,
      badge: `${formatFee(dueNow)} Booking Fee`,
      sublabel,
      ctaLabel: `Pay ${formatFee(dueNow)} & Confirm`,
      badgeBg: 'rgba(139, 92, 246, 0.10)',
      badgeColor: '#6d28d9',
      badgeBorder: 'rgba(139, 92, 246, 0.25)',
    };
  }

  if (mode === 'full') {
    const dueNow = fee > 0 ? fee : Math.round(Number(doc?.amountDue) || 0);
    return {
      mode: 'full' as const,
      isFree: dueNow <= 0,
      dueNow,
      totalFee: dueNow,
      balanceAtClinic: 0,
      badge: dueNow > 0 ? `${formatFee(dueNow)} Consultation Fee` : 'Pay Online',
      sublabel: 'Full fee paid online · Nothing to pay at clinic',
      ctaLabel: dueNow > 0 ? `Pay ${formatFee(dueNow)} & Book` : 'Confirm Booking',
      badgeBg: 'rgba(26, 107, 204, 0.10)',
      badgeColor: '#1a6bcc',
      badgeBorder: 'rgba(26, 107, 204, 0.25)',
    };
  }

  return {
    mode: 'free' as const,
    isFree: true,
    dueNow: 0,
    totalFee: fee,
    balanceAtClinic: fee,
    badge: 'Pay at Clinic',
    sublabel: fee > 0 ? `Zero online fee · ${formatFee(fee)} at clinic` : 'Zero online fee · Book now',
    ctaLabel: 'Confirm Free Appointment',
    badgeBg: 'rgba(22, 163, 74, 0.10)',
    badgeColor: '#15803d',
    badgeBorder: 'rgba(22, 163, 74, 0.25)',
  };
}

export function getModeFeeInfo(
  doc: {
    bookingMode?: string | null;
    consultationFee?: number | null;
    onlineFee?: number | null;
    offlineFee?: number | null;
    consultationMode?: string | null;
  } | null | undefined,
  chosenMode: 'online' | 'offline' = 'offline',
) {
  const mode = chosenMode === 'online' ? 'online' : 'offline';
  const baseFee = Number(doc?.consultationFee) || 0;
  const resolvedFee = mode === 'online'
    ? (doc?.onlineFee != null ? Number(doc.onlineFee) : baseFee)
    : (doc?.offlineFee != null ? Number(doc.offlineFee) : baseFee);

  const bMode = String(doc?.bookingMode || 'free').toLowerCase();
  const baseInfo = getDoctorFeeInfo({
    bookingMode: bMode,
    consultationFee: resolvedFee,
    amountDue: bMode === 'partial' ? 99 : bMode === 'full' ? resolvedFee : 0,
  });

  const dueNow = mode === 'online'
    ? (resolvedFee > 0 ? (bMode === 'free' ? 0 : bMode === 'partial' ? 99 : resolvedFee) : 0)
    : baseInfo.dueNow;

  return {
    ...baseInfo,
    chosenMode: mode,
    resolvedFee,
    dueNow,
    sublabel: mode === 'online'
      ? (dueNow > 0 ? `Video Consultation · Pay ${formatFee(dueNow)} online` : `Video Consultation · ${resolvedFee > 0 ? formatFee(resolvedFee) : 'Free'}`)
      : baseInfo.sublabel,
  };
}

/* ── Date / Time helpers (IST-safe & UTC calendar aligned) ── */
export function getTodayIST(): string {
  try {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function getTomorrowIST(): string {
  const d = new Date(Date.now() + 86_400_000);
  try {
    return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export function formatSlotDateDisplay(dateStr?: string | null): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const today = getTodayIST();
  const tomorrow = getTomorrowIST();
  const base = dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  if (dateStr === today) return `Today, ${base}`;
  if (dateStr === tomorrow) return `Tomorrow, ${base}`;
  return base;
}

export function formatTime12h(timeStr?: string | null): string {
  if (!timeStr) return 'Queue Slot';
  const m = String(timeStr).match(/^(\d{1,2}):(\d{2})/);
  if (!m) return timeStr;
  const h = Number(m[1]);
  const min = m[2];
  if (h === 0 && min === '00') return 'Queue Serial';
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${min} ${ampm}`;
}

/* ── Booking status helpers ── */
export function normalizeBookingStatus(raw?: string | null): string {
  const s = String(raw || 'pending').trim();
  const low = s.toLowerCase();
  if (low === 'booking_confirmed' || low === 'confirmed') return 'confirmed';
  if (low === 'booking_sent' || low === 'pending') return 'pending';
  if (low === 'awaiting_payment') return 'awaiting_payment';
  if (low === 'in_opd') return 'in_opd';
  if (low === 'visited') return 'visited';
  if (low === 'completed' || low === 'done') return 'completed';
  if (low === 'cancelled' || low === 'canceled') return 'cancelled';
  if (low === 'no_show') return 'no_show';
  if (low === 'expired') return 'expired';
  if (low === 'rescheduled') return 'rescheduled';
  return low;
}

export function isActiveQueueStatus(raw?: string | null): boolean {
  const norm = normalizeBookingStatus(raw);
  return ['pending', 'confirmed', 'visited', 'in_opd', 'rescheduled'].includes(norm);
}

export function isCancellableBookingStatus(raw?: string | null): boolean {
  const norm = normalizeBookingStatus(raw);
  return ['pending', 'confirmed', 'awaiting_payment', 'rescheduled'].includes(norm);
}

export const BOOKING_STATUS_META: Record<string, { label: string; bg: string; color: string; border: string }> = {
  awaiting_payment: { label: 'Payment Pending', bg: 'rgba(217, 119, 6, 0.12)', color: '#b45309', border: 'rgba(217, 119, 6, 0.3)' },
  pending:          { label: 'Requested',       bg: 'rgba(37, 99, 235, 0.10)', color: '#1d4ed8', border: 'rgba(37, 99, 235, 0.25)' },
  confirmed:        { label: 'Confirmed',       bg: 'rgba(22, 163, 74, 0.12)', color: '#15803d', border: 'rgba(22, 163, 74, 0.28)' },
  visited:          { label: 'Checked In',      bg: 'rgba(13, 148, 136, 0.12)', color: '#0f766e', border: 'rgba(13, 148, 136, 0.28)' },
  in_opd:           { label: 'In Chamber Now',  bg: 'rgba(124, 58, 237, 0.12)', color: '#6d28d9', border: 'rgba(124, 58, 237, 0.3)' },
  rescheduled:      { label: 'Rescheduled',     bg: 'rgba(217, 119, 6, 0.12)', color: '#b45309', border: 'rgba(217, 119, 6, 0.28)' },
  completed:        { label: 'Completed',       bg: 'rgba(22, 163, 74, 0.10)', color: '#166534', border: 'rgba(22, 163, 74, 0.25)' },
  cancelled:        { label: 'Cancelled',       bg: 'rgba(220, 38, 38, 0.10)', color: '#b91c1c', border: 'rgba(220, 38, 38, 0.25)' },
  no_show:          { label: 'No Show',         bg: 'rgba(100, 116, 139, 0.12)', color: '#475569', border: 'rgba(100, 116, 139, 0.25)' },
  expired:          { label: 'Expired',         bg: 'rgba(100, 116, 139, 0.12)', color: '#475569', border: 'rgba(100, 116, 139, 0.25)' },
};

/* ── Search & Specialty Intelligence ── */
export const DOCTOR_CODE_REGEX = /^[A-Za-z]{4}\d{6}$/;

export const DOCTOR_SPECIALTIES = [
  'All',
  'General Physician',
  'Cardiologist',
  'Dermatologist',
  'Pediatrician',
  'Gynecologist',
  'Orthopedic',
  'ENT Specialist',
  'Neurologist',
  'Dentist',
  'Ophthalmologist',
  'Psychiatrist',
  'Gastroenterologist',
  'Diabetologist',
  'Urologist',
  'Pulmonologist',
  'Ayurveda',
];

export const SYMPTOM_INTENT_CHIPS: { label: string; symptom: string; specialty: string }[] = [
  { label: 'Fever / Cold / Cough', specialty: 'General Physician', symptom: 'Fever, cold, or body ache' },
  { label: 'Chest Pain / BP', specialty: 'Cardiologist', symptom: 'Chest discomfort or high blood pressure' },
  { label: 'Skin / Hair / Rash', specialty: 'Dermatologist', symptom: 'Skin rash, itching, or hair fall' },
  { label: 'Child Health', specialty: 'Pediatrician', symptom: 'Child fever or pediatric consultation' },
  { label: 'Bone / Joint Pain', specialty: 'Orthopedic', symptom: 'Back, knee, or joint pain' },
  { label: 'Women’s Health', specialty: 'Gynecologist', symptom: 'Gynecological or maternity checkup' },
  { label: 'Tooth / Dental', specialty: 'Dentist', symptom: 'Toothache or dental checkup' },
  { label: 'Eye / Vision', specialty: 'Ophthalmologist', symptom: 'Eye irritation or vision check' },
  { label: 'Ear / Nose / Throat', specialty: 'ENT Specialist', symptom: 'Ear pain, sinus, or sore throat' },
  { label: 'Stomach / Digestion', specialty: 'Gastroenterologist', symptom: 'Acidity, stomach pain, or digestion' },
  { label: 'Diabetes / Sugar', specialty: 'Diabetologist', symptom: 'Blood sugar or thyroid check' },
  { label: 'Headache / Migraine', specialty: 'Neurologist', symptom: 'Severe headache, migraine, or dizziness' },
];

export function matchSymptomSpecialty(query: string): string | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const rules: [RegExp, string][] = [
    [/\b(chest|heart|bp|palpitation|cardiac|hypertension)\b/, 'Cardiologist'],
    [/\b(skin|acne|rash|hair|eczema|pimple|itching|fungal)\b/, 'Dermatologist'],
    [/\b(child|baby|kid|pediatric|infant|vaccine)\b/, 'Pediatrician'],
    [/\b(bone|joint|knee|back|fracture|ortho|arthritis|shoulder)\b/, 'Orthopedic'],
    [/\b(tooth|teeth|gum|dental|cavity|root canal)\b/, 'Dentist'],
    [/\b(eye|vision|cataract|glasses|blur)\b/, 'Ophthalmologist'],
    [/\b(ear|nose|throat|sinus|tonsil|hearing|ent)\b/, 'ENT Specialist'],
    [/\b(pregnan|period|pcos|gynae|gyne|women)\b/, 'Gynecologist'],
    [/\b(stomach|gas|acidity|liver|ulcer|constipation|gastro)\b/, 'Gastroenterologist'],
    [/\b(migraine|headache|nerve|seizure|stroke|neuro)\b/, 'Neurologist'],
    [/\b(sugar|diabet|insulin|thyroid|hormone)\b/, 'Diabetologist'],
    [/\b(kidney|urine|stone|prostate|urolog)\b/, 'Urologist'],
    [/\b(asthma|breath|lung|chest congestion|pulmo)\b/, 'Pulmonologist'],
    [/\b(anxiety|depress|stress|sleep|mental|psych)\b/, 'Psychiatrist'],
    [/\b(fever|bukhar|cold|cough|flu|weakness|general)\b/, 'General Physician'],
  ];
  for (const [re, spec] of rules) {
    if (re.test(q)) return spec;
  }
  return null;
}

/* ── Security & SEO Helpers ── */
export function sanitizeRedirectPath(raw: string | null | undefined, fallback = '/doctor'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  // Allow strictly relative paths starting with a single '/' (reject '//', 'http:', 'javascript:', etc.)
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || /^\/[\\]/.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

export function safeJsonLd(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export function getDoctorInitials(name?: string | null): string {
  return (name || 'Dr')
    .replace(/^dr\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || 'DR';
}
