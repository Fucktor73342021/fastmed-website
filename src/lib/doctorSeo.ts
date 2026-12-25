import type { Metadata } from 'next';
import type { CalendarDateEntry, DoctorClinicOption, DoctorPublicProfile, SlotEntry } from './doctorTypes';
import { formatSlotDateDisplay, formatTime12h } from './doctorTypes';
import { buildDoctorAiBrief } from './doctorAiNarrative';
import { extractDoctorCityNames, getDoctorPrimaryCity } from './doctorTaxonomy';

const BASE_URL = 'https://flashmed.in';

export function buildDoctorMetadata(
  doctor: DoctorPublicProfile,
  options?: {
    isCanonicalPage?: boolean;
    clinics?: DoctorClinicOption[];
    upcomingDates?: CalendarDateEntry[];
  },
): Metadata {
  const canonicalUrl = `${BASE_URL}/doctors/${encodeURIComponent(doctor.id)}`;
  const specialty = doctor.specialty || 'General Physician';
  const clinics = options?.clinics || [];
  const upcomingDates = options?.upcomingDates || [];
  const nextOpen = upcomingDates.find((d) => d.status === 'available');

  const rawClinicName = doctor.clinic?.name || doctor.clinicName || doctor.facilityName || '';
  const clinicLabel =
    rawClinicName && rawClinicName.trim().toLowerCase() !== doctor.name.trim().toLowerCase()
      ? rawClinicName.trim()
      : '';
  const city = getDoctorPrimaryCity(doctor);
  const allCities = Array.from(
    new Set([
      ...extractDoctorCityNames(doctor),
      ...clinics.flatMap((c) =>
        c.clinicAddress
          ? extractDoctorCityNames({
              id: c.doctorId,
              name: doctor.name,
              facilityAddress: c.clinicAddress,
            })
          : [],
      ),
    ]),
  ).slice(0, 6);

  const qual = doctor.qualifications ? ` (${doctor.qualifications})` : '';
  const feeText =
    doctor.consultationFee && Number(doctor.consultationFee) > 0
      ? `Fee ₹${Math.round(Number(doctor.consultationFee))}.`
      : 'Zero online booking fee (Pay at Clinic).';

  const displayDocName = /^dr\.?\s/i.test(doctor.name) ? doctor.name : `Dr. ${doctor.name}`;
  const title = `Book ${displayDocName}${qual} — ${specialty}${city ? ` in ${city}` : ''}${clinicLabel ? ` | ${clinicLabel}` : ''} | Real-Time OPD Slot`;

  const scheduleSnippet = nextOpen
    ? `Verified real-time OPD slots open (${formatSlotDateDisplay(nextOpen.date)}: ${nextOpen.availableCount ?? 'multiple'} tokens available).`
    : 'Verified real-time OPD schedule and instant queue token confirmation.';

  const description = `Book confirmed online OPD appointment with ${displayDocName}${qual}, ${specialty}${
    clinics.length > 1
      ? ` across ${clinics.length} clinics (${clinics.map((c) => c.clinicName).filter(Boolean).slice(0, 3).join(', ')})`
      : clinicLabel
        ? ` at ${clinicLabel}`
        : ''
  }${allCities.length > 0 ? ` in ${allCities.join(', ')}` : ''}. ${scheduleSnippet} ${feeText} Instant online token booking via FlashMed Web & Android App without calling.`;

  const keywords = [
    doctor.name,
    displayDocName,
    `${doctor.name} appointment booking online`,
    `${displayDocName} online appointment`,
    `${displayDocName} ${city || 'booking'}`.trim(),
    specialty,
    `best ${specialty}${city ? ` in ${city}` : ''}`,
    ...allCities.map((c) => `${specialty} in ${c}`),
    ...clinics.map((c) => `${displayDocName} ${c.clinicName || ''}`.trim()),
    clinicLabel,
    doctor.qualifications || '',
    doctor.doctorCode || '',
    doctor.id,
    'FlashMed online doctor appointment',
  ].filter(Boolean);

  const image = doctor.photos?.[0] || doctor.photoUrl || undefined;

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    robots:
      options?.isCanonicalPage === false
        ? { index: false, follow: true }
        : {
            index: true,
            follow: true,
            googleBot: {
              index: true,
              follow: true,
              'max-snippet': -1,
              'max-image-preview': 'large',
            },
          },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'FlashMed',
      type: 'profile',
      ...(image ? { images: [{ url: image, alt: `${displayDocName} — ${specialty}` }] } : {}),
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title: `${displayDocName} — ${specialty} | FlashMed`,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export function buildDoctorJsonLd(
  doctor: DoctorPublicProfile,
  clinics: DoctorClinicOption[] = [],
  upcomingDates: CalendarDateEntry[] = [],
  nextDateSlots: SlotEntry[] = [],
) {
  const canonicalUrl = `${BASE_URL}/doctors/${encodeURIComponent(doctor.id)}`;
  const brief = buildDoctorAiBrief(doctor, clinics, upcomingDates, nextDateSlots);
  const specialty = brief.specialty;
  const clinicName = doctor.clinic?.name || doctor.clinicName || doctor.facilityName || 'FlashMed Partner Clinic';
  const loc = doctor.location;
  const city = brief.primaryCity;

  const photo = doctor.photos?.[0] || doctor.photoUrl || undefined;
  const fee = Number(doctor.consultationFee || 0);

  const allClinicNodes =
    clinics.length > 0
      ? clinics.map((c) => ({
          '@type': 'MedicalClinic',
          name: c.clinicName || clinicName,
          url: `${BASE_URL}/doctors/${encodeURIComponent(c.doctorId)}`,
          ...(c.clinicAddress
            ? {
                address: {
                  '@type': 'PostalAddress',
                  streetAddress: c.clinicAddress,
                  addressCountry: 'IN',
                },
              }
            : {}),
        }))
      : [
          {
            '@type': 'MedicalClinic',
            name: clinicName,
            ...(loc
              ? {
                  address: {
                    '@type': 'PostalAddress',
                    streetAddress: loc.address || loc.locality || undefined,
                    addressLocality: loc.city || city || loc.district || undefined,
                    addressRegion: loc.state || undefined,
                    postalCode: loc.pinCode || undefined,
                    addressCountry: 'IN',
                  },
                }
              : {}),
            ...(doctor.facilityCoordinates?.lat && doctor.facilityCoordinates?.lng
              ? {
                  geo: {
                    '@type': 'GeoCoordinates',
                    latitude: doctor.facilityCoordinates.lat,
                    longitude: doctor.facilityCoordinates.lng,
                  },
                }
              : {}),
          },
        ];

  const firstOpenDate = brief.nextOpenDates[0];
  const firstOpenSlot = brief.firstOpenSlotsSample[0];

  const physicianGraph: Record<string, unknown> = {
    '@type': 'Physician',
    '@id': `${canonicalUrl}#physician`,
    name: brief.displayName,
    alternateName: doctor.name !== brief.displayName ? doctor.name : undefined,
    url: canonicalUrl,
    ...(photo ? { image: photo } : {}),
    medicalSpecialty: specialty,
    description: brief.directBookingParagraph,
    identifier: [
      { '@type': 'PropertyValue', name: 'FlashMedDoctorID', value: doctor.id },
      ...(doctor.doctorCode
        ? [{ '@type': 'PropertyValue', name: 'FlashMedDoctorCode', value: doctor.doctorCode }]
        : []),
    ],
    worksFor: allClinicNodes.length === 1 ? allClinicNodes[0] : allClinicNodes,
    ...(brief.allCities.length > 0
      ? {
          areaServed: brief.allCities.map((c) => ({ '@type': 'City', name: c })),
        }
      : {}),
    ...(doctor.qualifications ? { hasCredential: doctor.qualifications } : {}),
    availableService: brief.specialtyContext.commonConditions.map((cond) => ({
      '@type': 'MedicalProcedure',
      name: cond,
    })),
    ...(fee > 0
      ? {
          priceRange: `₹${Math.round(fee)}`,
          makesOffer: {
            '@type': 'Offer',
            name: `${specialty} OPD Consultation`,
            price: String(Math.round(fee)),
            priceCurrency: 'INR',
            availability: doctor.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            url: canonicalUrl,
            ...(firstOpenDate ? { validFrom: firstOpenDate.date } : {}),
          },
        }
      : {
          makesOffer: {
            '@type': 'Offer',
            name: `${specialty} OPD Token Booking (Pay at Clinic)`,
            price: '0',
            priceCurrency: 'INR',
            availability: doctor.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            url: canonicalUrl,
          },
        }),
    ...(doctor.rating && Number(doctor.rating) > 0 && Number(doctor.ratingCount || 0) > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(doctor.rating).toFixed(1),
            ratingCount: Number(doctor.ratingCount),
            bestRating: '5',
            worstRating: '1',
          },
        }
      : {}),
    ...(Array.isArray(doctor.reviews) && doctor.reviews.length > 0
      ? {
          review: doctor.reviews.slice(0, 5).map((r) => ({
            '@type': 'Review',
            author: { '@type': 'Person', name: r.reviewerName || 'Verified Patient' },
            reviewRating: {
              '@type': 'Rating',
              ratingValue: String(r.rating),
              bestRating: '5',
              worstRating: '1',
            },
            ...(r.review ? { reviewBody: r.review } : {}),
          })),
        }
      : {}),
    potentialAction: {
      '@type': 'ReserveAction',
      name: `Book Verified OPD Appointment with ${brief.displayName}${
        firstOpenDate ? ` (Next open: ${firstOpenDate.date}${firstOpenSlot ? ` ${formatTime12h(firstOpenSlot.time)}` : ''})` : ''
      }`,
      target: [
        {
          '@type': 'EntryPoint',
          urlTemplate: canonicalUrl,
          actionPlatform: [
            'https://schema.org/DesktopWebPlatform',
            'https://schema.org/MobileWebPlatform',
            'https://schema.org/AndroidPlatform',
          ],
        },
        {
          '@type': 'EntryPoint',
          urlTemplate: brief.qrBookUrl,
          actionPlatform: 'https://schema.org/MobileWebPlatform',
        },
        {
          '@type': 'EntryPoint',
          urlTemplate: `${BASE_URL}/api/mcp`,
          encodingType: 'application/json',
          contentType: 'application/json',
          actionPlatform: [
            'https://schema.org/DesktopWebPlatform',
            'https://schema.org/MobileWebPlatform',
            'https://schema.org/IOSPlatform',
            'https://schema.org/AndroidPlatform',
          ],
        },
      ],
      result: {
        '@type': 'Reservation',
        name: `Confirmed OPD Queue Token — ${brief.displayName}`,
      },
    },
  };

  const howToGraph = {
    '@type': 'HowTo',
    name: `How to book an online appointment with ${brief.displayName} via FlashMed`,
    description: brief.scheduleHeadline,
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Select clinic location, OPD date, and queue slot',
        text: `Open ${canonicalUrl}, pick your preferred clinic (${clinics.length} listed) and choose an open queue slot from the live 45-day calendar.`,
        url: canonicalUrl,
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Verify phone via 1-step mobile OTP',
        text: 'Enter your 10-digit Indian mobile number and verify with OTP directly in the browser or the FlashMed Android App.',
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Receive instant OPD token & track live queue',
        text: 'Get your confirmed queue serial number immediately and track which token is currently in the doctor chamber.',
      },
    ],
  };

  const faqGraph = {
    '@type': 'FAQPage',
    mainEntity: brief.faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    })),
  };

  const breadcrumbGraph = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
      { '@type': 'ListItem', position: 2, name: 'Doctors', item: `${BASE_URL}/doctors` },
      { '@type': 'ListItem', position: 3, name: brief.displayName, item: canonicalUrl },
    ],
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [physicianGraph, howToGraph, faqGraph, breadcrumbGraph],
  };
}
