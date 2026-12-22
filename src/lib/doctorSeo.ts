import type { Metadata } from 'next';
import type { DoctorClinicOption, DoctorPublicProfile } from './doctorTypes';

const BASE_URL = 'https://flashmed.in';

export function buildDoctorMetadata(
  doctor: DoctorPublicProfile,
  options?: { isCanonicalPage?: boolean },
): Metadata {
  const canonicalUrl = `${BASE_URL}/doctors/${encodeURIComponent(doctor.id)}`;
  const specialty = doctor.specialty || 'General Physician';
  const clinicName = doctor.clinic?.name || doctor.clinicName || doctor.facilityName || 'Partner Clinic';
  const city = doctor.location?.city || doctor.location?.district || '';
  const qual = doctor.qualifications ? ` (${doctor.qualifications})` : '';
  const feeText =
    doctor.consultationFee && Number(doctor.consultationFee) > 0
      ? `Fee ₹${Math.round(Number(doctor.consultationFee))}.`
      : 'Instant OPD slot booking.';

  const title = `${doctor.name}${qual} — ${specialty}${city ? ` in ${city}` : ''} | ${clinicName} | Book Online`;
  const description = `Book confirmed OPD appointment with ${doctor.name}${qual}, ${specialty} at ${clinicName}${city ? `, ${city}` : ''}. ${
    doctor.experience ? `${doctor.experience}+ years experience. ` : ''
  }${doctor.rating && Number(doctor.rating) > 0 ? `Rated ${Number(doctor.rating).toFixed(1)}★ (${doctor.ratingCount || 0} reviews). ` : ''}${feeText} Live queue tracking on FlashMed.`;

  const keywords = [
    doctor.name,
    `${doctor.name} appointment`,
    `${doctor.name} booking`,
    `${doctor.name} ${clinicName}`,
    specialty,
    city ? `${specialty} in ${city}` : `${specialty} near me`,
    clinicName,
    doctor.qualifications || '',
    doctor.doctorCode || '',
    doctor.id,
    'FlashMed doctor booking',
    'book doctor online India',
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
      ...(image ? { images: [{ url: image, alt: `${doctor.name} — ${specialty}` }] } : {}),
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title: `${doctor.name} — ${specialty} | FlashMed`,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export function buildDoctorJsonLd(
  doctor: DoctorPublicProfile,
  clinics: DoctorClinicOption[] = [],
) {
  const canonicalUrl = `${BASE_URL}/doctors/${encodeURIComponent(doctor.id)}`;
  const specialty = doctor.specialty || 'General Physician';
  const clinicName = doctor.clinic?.name || doctor.clinicName || doctor.facilityName || 'FlashMed Partner Clinic';
  const loc = doctor.location;
  const fullAddress = [loc?.address, loc?.locality, loc?.city || loc?.district, loc?.state, loc?.pinCode]
    .filter(Boolean)
    .join(', ');

  const photo = doctor.photos?.[0] || doctor.photoUrl || undefined;
  const fee = Number(doctor.consultationFee || 0);

  const medicalClinicNode = {
    '@type': 'MedicalClinic',
    name: clinicName,
    ...(fullAddress
      ? {
          address: {
            '@type': 'PostalAddress',
            streetAddress: loc?.address || loc?.locality || undefined,
            addressLocality: loc?.city || loc?.district || undefined,
            addressRegion: loc?.state || undefined,
            postalCode: loc?.pinCode || undefined,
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
    ...(clinics.length > 1
      ? {
          department: clinics.map((c) => ({
            '@type': 'MedicalClinic',
            name: c.clinicName || clinicName,
            url: `${BASE_URL}/doctors/${encodeURIComponent(c.doctorId)}`,
          })),
        }
      : {}),
  };

  const physicianGraph: Record<string, unknown> = {
    '@type': 'Physician',
    '@id': `${canonicalUrl}#physician`,
    name: doctor.name,
    url: canonicalUrl,
    ...(photo ? { image: photo } : {}),
    medicalSpecialty: specialty,
    description:
      doctor.about ||
      `Book OPD appointment with ${doctor.name}, ${specialty} at ${clinicName}${loc?.city ? ` in ${loc.city}` : ''}.`,
    identifier: [
      { '@type': 'PropertyValue', name: 'FlashMedDoctorID', value: doctor.id },
      ...(doctor.doctorCode
        ? [{ '@type': 'PropertyValue', name: 'FlashMedDoctorCode', value: doctor.doctorCode }]
        : []),
    ],
    worksFor: medicalClinicNode,
    ...(doctor.qualifications ? { hasCredential: doctor.qualifications } : {}),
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
          },
        }
      : {}),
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
      name: `Book Appointment with ${doctor.name}`,
      target: {
        '@type': 'EntryPoint',
        urlTemplate: canonicalUrl,
        actionPlatform: [
          'https://schema.org/DesktopWebPlatform',
          'https://schema.org/MobileWebPlatform',
          'https://schema.org/AndroidPlatform',
        ],
      },
      result: {
        '@type': 'Reservation',
        name: `OPD Slot — ${doctor.name}`,
      },
    },
  };

  const breadcrumbGraph = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: BASE_URL },
      { '@type': 'ListItem', position: 2, name: 'Doctors', item: `${BASE_URL}/doctors` },
      { '@type': 'ListItem', position: 3, name: doctor.name, item: canonicalUrl },
    ],
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [physicianGraph, breadcrumbGraph],
  };
}
