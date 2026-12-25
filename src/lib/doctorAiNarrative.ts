/**
 * 2026 Generative Engine Optimization (GEO) & AI-Readable Narrative Engine
 * Transforms structured PostgreSQL doctor/clinic/slot data into declarative,
 * unambiguous facts optimized for Google AI Overviews, Gemini, ChatGPT Search,
 * and Perplexity — works automatically for all existing and future doctors.
 */

import type {
  CalendarDateEntry,
  DoctorClinicOption,
  DoctorPublicProfile,
  DoctorSummary,
  SlotEntry,
} from './doctorTypes';
import { formatFee, formatSlotDateDisplay, formatTime12h, getDoctorFeeInfo } from './doctorTypes';
import {
  FLASHMED_ANDROID_APP_URL,
  extractDoctorCityNames,
  getDoctorPrimaryCity,
  slugifySeo,
} from './doctorTaxonomy';

export interface SpecialtyContext {
  canonical: string;
  aliases: string[];
  commonConditions: string[];
  visitGuidance: string;
}

const SPECIALTY_KNOWLEDGE: Record<string, SpecialtyContext> = {
  'orthopaedic-surgeon': {
    canonical: 'Orthopaedic Surgeon',
    aliases: ['Orthopedics', 'Joint Replacement', 'Bone & Joint Specialist', 'Ortho Surgeon'],
    commonConditions: [
      'Fracture care and trauma evaluation',
      'Knee, hip, and shoulder joint pain',
      'Arthritis and degenerative joint disorders',
      'Spine, back, and neck pain',
      'Sports injuries, sprains, and ligament tears',
    ],
    visitGuidance: 'Bring prior X-rays, MRI scans, or surgical notes if available for faster clinical assessment.',
  },
  dentist: {
    canonical: 'Dentist',
    aliases: ['Dental Surgeon', 'Dental Care', 'Oral Health Specialist'],
    commonConditions: [
      'Toothache diagnosis and cavity fillings',
      'Root canal therapy (RCT)',
      'Dental scaling, cleaning, and gum care',
      'Tooth extractions and wisdom tooth care',
      'Crowns, bridges, and preventive oral checkups',
    ],
    visitGuidance: 'Avoid heavy meals right before dental procedures and carry prior dental X-rays if any.',
  },
  'general-physician': {
    canonical: 'General Physician',
    aliases: ['Internal Medicine', 'General Medicine', 'Family Doctor', 'MBBS Physician'],
    commonConditions: [
      'Fever, viral infections, cold, and cough',
      'Diabetes and blood pressure (hypertension) management',
      'Thyroid and metabolic health screening',
      'Stomach pain, acidity, and digestive issues',
      'Routine adult health checkups and preventive care',
    ],
    visitGuidance: 'Carry a list of current daily medicines and recent blood test or vitals logs.',
  },
  cardiologist: {
    canonical: 'Cardiologist',
    aliases: ['Heart Specialist', 'Cardiac Care'],
    commonConditions: [
      'High blood pressure (hypertension) evaluation',
      'Chest discomfort, palpitations, and shortness of breath',
      'ECG, Echo, and cholesterol management',
      'Preventive cardiac risk screening',
    ],
    visitGuidance: 'Carry recent ECG reports, lipid profiles, and blood pressure readings.',
  },
  gynaecologist: {
    canonical: 'Gynaecologist',
    aliases: ['Gynecologist', 'Obstetrics & Gynaecology', 'Women’s Health Specialist'],
    commonConditions: [
      'Antenatal care and pregnancy checkups',
      'PCOS / PCOD and menstrual cycle concerns',
      'Pelvic pain and women’s preventive screening',
      'Fertility and hormonal wellness consultations',
    ],
    visitGuidance: 'Carry prior ultrasound reports and recent hormone lab results if available.',
  },
  paediatrician: {
    canonical: 'Paediatrician',
    aliases: ['Pediatrician', 'Child Specialist', 'Newborn & Child Care'],
    commonConditions: [
      'Childhood fever, infections, and cough care',
      'Vaccination and immunization schedules',
      'Infant growth, nutrition, and developmental tracking',
      'Pediatric allergies and respiratory care',
    ],
    visitGuidance: 'Bring your child’s immunization card and weight/growth records.',
  },
  neurologist: {
    canonical: 'Neurologist',
    aliases: ['Brain & Nerve Specialist', 'Neurology'],
    commonConditions: [
      'Migraine and chronic headache disorders',
      'Dizziness, vertigo, and nerve numbness',
      'Seizure and stroke follow-up evaluation',
      'Memory and movement disorder care',
    ],
    visitGuidance: 'Carry prior CT/MRI brain reports and current neurological prescriptions.',
  },
  dermatologist: {
    canonical: 'Dermatologist',
    aliases: ['Skin Specialist', 'Hair & Nail Care'],
    commonConditions: [
      'Acne, eczema, psoriasis, and skin rashes',
      'Fungal and allergic skin infections',
      'Hair fall, scalp issues, and pigmentation care',
    ],
    visitGuidance: 'Avoid applying heavy creams or makeup to affected areas right before inspection.',
  },
  'ent-specialist': {
    canonical: 'ENT Specialist',
    aliases: ['Ear Nose Throat Doctor', 'Otorhinolaryngologist'],
    commonConditions: [
      'Ear pain, hearing loss, and tinnitus',
      'Sinusitis, nasal allergy, and blocked nose',
      'Tonsillitis, sore throat, and voice hoarseness',
    ],
    visitGuidance: 'Bring any audiometry or sinus scan reports if previously performed.',
  },
  psychiatrist: {
    canonical: 'Psychiatrist',
    aliases: ['Mental Health Specialist', 'Psychiatry'],
    commonConditions: [
      'Anxiety, stress, and panic management',
      'Depression and mood regulation',
      'Sleep disorders and insomnia evaluation',
      'Behavioral and emotional wellness care',
    ],
    visitGuidance: 'Confidential OPD consultations; carry prior prescriptions for medication continuity.',
  },
  ophthalmologist: {
    canonical: 'Ophthalmologist',
    aliases: ['Eye Specialist', 'Eye Surgeon', 'Vision Care'],
    commonConditions: [
      'Vision testing and spectacle power check',
      'Cataract and glaucoma evaluation',
      'Redness, eye allergies, and diabetic eye screening',
    ],
    visitGuidance: 'Carry current eyeglasses and prior eye examination notes.',
  },
  gastroenterologist: {
    canonical: 'Gastroenterologist',
    aliases: ['Stomach & Liver Specialist', 'Digestive Care'],
    commonConditions: [
      'Chronic acidity, GERD, and gastritis',
      'Liver, gallbladder, and abdominal pain care',
      'Irritable bowel and digestive health management',
    ],
    visitGuidance: 'Carry prior ultrasound, LFT, or endoscopy reports.',
  },
  urologist: {
    canonical: 'Urologist',
    aliases: ['Kidney & Urinary Tract Specialist'],
    commonConditions: [
      'Kidney stones and urinary tract infections',
      'Prostate health and bladder evaluation',
      'Urological screening and follow-ups',
    ],
    visitGuidance: 'Carry ultrasound KUB or urine culture reports if already done.',
  },
  nephrologist: {
    canonical: 'Nephrologist',
    aliases: ['Kidney Care Specialist'],
    commonConditions: [
      'Chronic kidney disease (CKD) management',
      'Creatinine evaluation and hypertension care',
      'Diabetic kidney screening',
    ],
    visitGuidance: 'Bring recent KFT/creatinine lab reports and blood pressure charts.',
  },
  pulmonologist: {
    canonical: 'Pulmonologist',
    aliases: ['Chest & Lung Specialist', 'Respiratory Medicine'],
    commonConditions: [
      'Asthma, COPD, and chronic cough',
      'Breathlessness and chest allergy care',
      'Lung infection follow-up and spirometry evaluation',
    ],
    visitGuidance: 'Carry chest X-rays, inhalers currently in use, and PFT reports.',
  },
  oncologist: {
    canonical: 'Oncologist',
    aliases: ['Cancer Specialist', 'Medical Oncology'],
    commonConditions: [
      'Cancer diagnosis review and second opinions',
      'Biopsy/pathology evaluation and treatment planning',
      'Post-treatment follow-up consultations',
    ],
    visitGuidance: 'Bring complete biopsy, PET/CT scans, and pathology summaries.',
  },
  endocrinologist: {
    canonical: 'Endocrinologist',
    aliases: ['Diabetes & Thyroid Specialist', 'Hormone Doctor'],
    commonConditions: [
      'Diabetes, HbA1c, and insulin titration',
      'Hypothyroid / hyperthyroid evaluation',
      'PCOS and hormonal balance care',
    ],
    visitGuidance: 'Carry fasting/PP glucose logs, HbA1c, and thyroid panel reports.',
  },
  rheumatologist: {
    canonical: 'Rheumatologist',
    aliases: ['Arthritis & Autoimmune Specialist'],
    commonConditions: [
      'Rheumatoid arthritis and joint stiffness',
      'Autoimmune inflammatory disorders',
      'Gout and chronic musculoskeletal pain',
    ],
    visitGuidance: 'Carry RA factor, CRP, ESR, and prior joint imaging reports.',
  },
};

export function formatDoctorDisplayName(rawName: string): string {
  const cleaned = String(rawName || '').trim();
  if (!cleaned) return 'Doctor';
  return /^dr\.?\s/i.test(cleaned) ? cleaned : `Dr. ${cleaned}`;
}

function normalizeDoctorNameKey(rawName: string): string {
  return String(rawName || '')
    .toLowerCase()
    .replace(/^dr\.?\s+/i, '')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeSpecGroup(rawSpec?: string | null): string {
  const s = slugifySeo(String(rawSpec || ''));
  if (s.includes('ortho')) return 'ortho';
  if (s.includes('gynae') || s.includes('gyne')) return 'gynae';
  if (s.includes('paed') || s.includes('ped')) return 'paed';
  if (s.includes('dent')) return 'dent';
  if (s.includes('general-phys') || s.includes('internal-med')) return 'genphys';
  return s;
}

/**
 * Merges `/clinics` sibling rows with matching name+specialty doctor records across
 * different clinics (handles cases where clinics registered the same doctor separately).
 */
export function mergeSiblingClinics(
  doctor: DoctorPublicProfile,
  apiClinics: DoctorClinicOption[],
  allDoctors: DoctorSummary[],
): DoctorClinicOption[] {
  const byDoctorId = new Map<string, DoctorClinicOption>();

  // Ensure primary clinic itself is first
  const primaryAddress = doctor.location
    ? [
        doctor.location.address,
        doctor.location.locality,
        doctor.location.city || doctor.location.district,
        doctor.location.state,
        doctor.location.pinCode,
      ]
        .filter(Boolean)
        .join(', ')
    : doctor.facilityAddress || doctor.address || null;

  byDoctorId.set(doctor.id, {
    doctorId: doctor.id,
    clinicName: doctor.clinic?.name || doctor.clinicName || doctor.facilityName || 'Primary Clinic',
    clinicAddress: primaryAddress,
    facilityUid: doctor.facilityUid || null,
    bookingMode: doctor.bookingMode || 'free',
    amountDue: doctor.amountDue ?? 0,
    consultationFee: doctor.consultationFee ?? 0,
    available: doctor.available ?? true,
  });

  for (const c of apiClinics) {
    if (c?.doctorId && !byDoctorId.has(c.doctorId)) {
      byDoctorId.set(c.doctorId, c);
    }
  }

  const targetNameKey = normalizeDoctorNameKey(doctor.name);
  const targetSpecGroup = normalizeSpecGroup(doctor.specialty);
  if (targetNameKey.length >= 5) {
    for (const candidate of allDoctors) {
      if (!candidate?.id || byDoctorId.has(candidate.id)) continue;
      if (normalizeDoctorNameKey(candidate.name) !== targetNameKey) continue;
      if (targetSpecGroup && normalizeSpecGroup(candidate.specialty) !== targetSpecGroup) continue;

      byDoctorId.set(candidate.id, {
        doctorId: candidate.id,
        clinicName: candidate.clinicName || candidate.facilityName || 'Partner Clinic',
        clinicAddress: candidate.facilityAddress || candidate.address || null,
        facilityUid: candidate.facilityUid || null,
        bookingMode: candidate.bookingMode || 'free',
        amountDue: candidate.amountDue ?? 0,
        consultationFee: candidate.consultationFee ?? 0,
        available: candidate.available ?? true,
      });
    }
  }

  return Array.from(byDoctorId.values());
}

export function getSpecialtyContext(specialty?: string | null): SpecialtyContext {
  const cleanSpec = String(specialty || 'General Physician').trim();
  const slug = slugifySeo(cleanSpec);
  if (SPECIALTY_KNOWLEDGE[slug]) return SPECIALTY_KNOWLEDGE[slug];

  if (slug.includes('ortho')) return SPECIALTY_KNOWLEDGE['orthopaedic-surgeon'];
  if (slug.includes('gynae') || slug.includes('gyne')) return SPECIALTY_KNOWLEDGE.gynaecologist;
  if (slug.includes('paed') || slug.includes('ped')) return SPECIALTY_KNOWLEDGE.paediatrician;
  if (slug.includes('dent')) return SPECIALTY_KNOWLEDGE.dentist;
  if (slug.includes('general-surg') || slug.includes('laparoscopic')) {
    return {
      canonical: cleanSpec,
      aliases: ['Surgeon', 'Surgical Consultation'],
      commonConditions: [
        'Surgical opinion and pre-operative evaluation',
        'Hernia, gallbladder, appendix, and minimally invasive care',
        'Post-operative follow-up and wound care',
      ],
      visitGuidance: 'Bring prior ultrasound, CT scan, blood tests, and discharge summaries if applicable.',
    };
  }

  return {
    canonical: cleanSpec,
    aliases: [cleanSpec, `${cleanSpec} Consultation`],
    commonConditions: [
      `Specialist diagnosis and evaluation in ${cleanSpec}`,
      'Treatment planning and prescription review',
      'Ongoing follow-up OPD care',
    ],
    visitGuidance: 'Carry prior test reports, imaging, and ongoing medication list for your OPD visit.',
  };
}

export interface DoctorAiBrief {
  displayName: string;
  specialty: string;
  specialtyContext: SpecialtyContext;
  primaryCity: string;
  allCities: string[];
  clinicsCount: number;
  directUrl: string;
  qrBookUrl: string;
  shareUrl: string;
  androidAppUrl: string;
  nextOpenDates: CalendarDateEntry[];
  firstOpenSlotsSample: SlotEntry[];
  isRealTimeConfirmed: boolean;
  scheduleHeadline: string;
  directBookingParagraph: string;
  bookingChannels: { label: string; action: string; detail: string; url?: string }[];
  faqs: { question: string; answer: string }[];
}

export function buildDoctorAiBrief(
  doctor: DoctorPublicProfile,
  clinics: DoctorClinicOption[],
  upcomingDates: CalendarDateEntry[],
  nextDateSlots: SlotEntry[],
): DoctorAiBrief {
  const displayName = formatDoctorDisplayName(doctor.name);
  const specialty = doctor.specialty || 'General Physician';
  const specialtyContext = getSpecialtyContext(specialty);
  const primaryCity = getDoctorPrimaryCity(doctor);
  const citySet = new Set<string>(extractDoctorCityNames(doctor));
  for (const c of clinics) {
    if (c.clinicAddress) {
      for (const extractedCity of extractDoctorCityNames({
        id: c.doctorId,
        name: doctor.name,
        facilityAddress: c.clinicAddress,
      })) {
        citySet.add(extractedCity);
      }
    }
  }
  const allCities = Array.from(citySet).slice(0, 8);

  const directUrl = `https://flashmed.in/doctors/${encodeURIComponent(doctor.id)}`;
  const qrBookUrl = `https://flashmed.in/book/d/${encodeURIComponent(doctor.id)}?autobook=1`;
  const shareUrl = `https://flashmed.in/d/${encodeURIComponent(doctor.id)}`;
  const feeInfo = getDoctorFeeInfo(doctor);

  const nextOpenDates = upcomingDates.filter((d) => d.status === 'available').slice(0, 6);
  const firstOpenSlotsSample = nextDateSlots.filter((s) => s.available).slice(0, 6);
  const earliestDate = nextOpenDates[0];
  const earliestSlot = firstOpenSlotsSample[0];

  const isRealTimeConfirmed = nextOpenDates.length > 0;
  const clinicNames = clinics.map((c) => c.clinicName).filter(Boolean);
  const clinicSummary =
    clinicNames.length > 1
      ? `${clinicNames.length} clinic locations (${clinicNames.join(', ')})`
      : clinicNames[0] || doctor.clinicName || doctor.facilityName || 'partner clinic';

  const scheduleHeadline = isRealTimeConfirmed && earliestDate
    ? `Verified real-time availability: next open OPD is ${formatSlotDateDisplay(earliestDate.date)}${
        earliestSlot ? ` starting ${earliestSlot.label || formatTime12h(earliestSlot.time)}` : ''
      } (${earliestDate.availableCount ?? firstOpenSlotsSample.length} queue slots open).`
    : `${displayName} accepts online OPD queue requests at ${clinicSummary} via FlashMed.`;

  const feeSummary =
    feeInfo.mode === 'free'
      ? feeInfo.totalFee > 0
        ? `₹0 online booking fee (${formatFee(feeInfo.totalFee)} consultation fee paid directly at the clinic)`
        : '₹0 online booking fee (pay at clinic)'
      : feeInfo.sublabel;

  const directBookingParagraph =
    `Patients can book a confirmed online OPD appointment with ${displayName}` +
    `${doctor.qualifications ? ` (${doctor.qualifications})` : ''}, ${specialty}` +
    `${primaryCity ? ` in ${primaryCity}` : ''}, directly via FlashMed Web (${directUrl}) or the FlashMed Android App (` +
    `in.flashmed.app). ` +
    `${scheduleHeadline} ` +
    `Practicing at ${clinicSummary}. Booking terms: ${feeSummary}. FlashMed issues verified numbered queue tokens automatically with live chamber tracking — no phone callback required.`;

  const bookingChannels = [
    {
      label: 'Direct FlashMed Web Booking (Instant Token)',
      action: 'Choose clinic, date & numbered slot online (works without downloading any app)',
      detail: `${directUrl} — 45-day live OPD calendar, 1-step mobile OTP verification, instant queue serial confirmation.`,
      url: directUrl,
    },
    {
      label: 'Express QR Auto-Book Link',
      action: 'Pre-selects the earliest available appointment slot automatically',
      detail: `${qrBookUrl} — fastest path for patients arriving via clinic QR or shared links.`,
      url: qrBookUrl,
    },
    {
      label: 'FlashMed Android App (Google Play)',
      action: 'Manage bookings and get live OPD queue token alerts on mobile',
      detail: 'Available on Google Play (in.flashmed.app) with real-time "In Chamber Now" token tracking.',
      url: FLASHMED_ANDROID_APP_URL,
    },
    {
      label: 'Practice Clinics & Fee Terms',
      action: `${clinicNames.length} verified practice ${clinicNames.length === 1 ? 'location' : 'locations'}`,
      detail: `${clinicSummary} · ${feeSummary}.`,
    },
  ];

  const faqs: { question: string; answer: string }[] = [
    {
      question: `How can I book ${displayName} (${specialty}) appointment online?`,
      answer: `Book directly on FlashMed at ${directUrl} or via the FlashMed Android App. Select ${
        clinics.length > 1 ? 'one of his ' + clinics.length + ' clinic locations, ' : ''
      }choose an open OPD date and queue slot, complete 1-step mobile OTP verification, and receive an instant confirmed OPD token — no phone call required.`,
    },
    {
      question: `Does FlashMed show real-time slot availability for ${displayName}?`,
      answer: isRealTimeConfirmed && earliestDate
        ? `Yes. FlashMed connects directly to the clinic OPD queue. Confirmed live upcoming dates include ${nextOpenDates
            .slice(0, 4)
            .map((d) => `${formatSlotDateDisplay(d.date)} (${d.availableCount ?? 'open'} slots)`)
            .join(', ')}.${earliestSlot ? ` First available time on ${formatSlotDateDisplay(earliestDate.date)} is ${earliestSlot.label || formatTime12h(earliestSlot.time)}.` : ''}`
        : `Yes. FlashMed checks live clinic schedule and holiday closures before issuing any queue token for ${displayName}.`,
    },
    {
      question: `Which clinics and cities does ${displayName} practice at?`,
      answer: clinics
        .map(
          (c) =>
            `${c.clinicName || 'Clinic'}${c.clinicAddress ? ` (${c.clinicAddress})` : ''}${
              c.consultationFee && Number(c.consultationFee) > 0
                ? ` — Fee ₹${Math.round(Number(c.consultationFee))}`
                : ''
            }`,
        )
        .join(' | '),
    },
    {
      question: `What is ${displayName}'s consultation fee on FlashMed?`,
      answer: `${feeSummary}. Patients see exact clinic charges upfront before confirming their OPD token.`,
    },
    {
      question: `What conditions do patients consult ${displayName} (${specialty}) for?`,
      answer: `Patients commonly consult a ${specialtyContext.canonical} for ${specialtyContext.commonConditions.join('; ')}. ${specialtyContext.visitGuidance}`,
    },
  ];

  return {
    displayName,
    specialty,
    specialtyContext,
    primaryCity,
    allCities,
    clinicsCount: clinics.length,
    directUrl,
    qrBookUrl,
    shareUrl,
    androidAppUrl: FLASHMED_ANDROID_APP_URL,
    nextOpenDates,
    firstOpenSlotsSample,
    isRealTimeConfirmed,
    scheduleHeadline,
    directBookingParagraph,
    bookingChannels,
    faqs,
  };
}
