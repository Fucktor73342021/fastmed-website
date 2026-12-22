import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { fetchAllDoctorsSSR } from '@/lib/doctorServer';
import { safeJsonLd } from '@/lib/doctorTypes';
import DoctorDirectoryClient from '@/components/doctors/DoctorDirectoryClient';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Find & Book Verified Doctors Online — OPD Slots & Clinics',
  description:
    'Search verified doctors across India by name, specialty, clinic, city, or Doctor Code. View real-time OPD queue availability, consultation fees, and book online on FlashMed.',
  keywords: [
    'book doctor online',
    'find doctors near me',
    'OPD appointment booking',
    'clinic token booking',
    'FlashMed doctors',
    'Cardiologist',
    'Dermatologist',
    'General Physician',
    'Pediatrician',
  ],
  alternates: { canonical: 'https://flashmed.in/doctors' },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-snippet': -1 },
  },
  openGraph: {
    title: 'Find & Book Verified Doctors Online — FlashMed',
    description:
      'Browse verified specialists, live clinic slots, and book confirmed OPD tokens online with FlashMed.',
    url: 'https://flashmed.in/doctors',
    siteName: 'FlashMed',
    type: 'website',
  },
};

export default async function DoctorsDirectoryPage() {
  const doctors = await fetchAllDoctorsSSR(300);

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Verified Doctors on FlashMed',
    url: 'https://flashmed.in/doctors',
    numberOfItems: doctors.length,
    itemListElement: doctors.slice(0, 100).map((d, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'Physician',
        name: d.name,
        url: `https://flashmed.in/doctors/${encodeURIComponent(d.id)}`,
        medicalSpecialty: d.specialty || 'General Physician',
        ...(d.clinicName || d.facilityName
          ? {
              worksFor: {
                '@type': 'MedicalClinic',
                name: d.clinicName || d.facilityName,
              },
            }
          : {}),
      },
    })),
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', color: '#0f172a', fontFamily: 'var(--font-sans, Inter, sans-serif)' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(itemListSchema) }}
      />

      <header style={{
        background: '#fff',
        borderBottom: '1px solid #e2e8f0',
        position: 'sticky',
        top: 0,
        zIndex: 40,
      }}>
        <div style={{
          maxWidth: 1180,
          margin: '0 auto',
          padding: '12px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <div style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #1a6bcc, #0077b6)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
              fontSize: 17,
            }}>
              F
            </div>
            <div>
              <div style={{ fontWeight: 900, fontSize: 16, color: '#0f172a', lineHeight: 1.1 }}>FlashMed</div>
              <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>Verified Doctors Directory</div>
            </div>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link
              href="/appointments"
              style={{ fontSize: 13.5, fontWeight: 700, color: '#475569', textDecoration: 'none', padding: '7px 10px' }}
            >
              My Appointments
            </Link>
            <Link
              href="/login"
              style={{
                padding: '8px 14px',
                borderRadius: 10,
                background: '#1a6bcc',
                color: '#fff',
                fontSize: 13,
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              Sign In / OTP
            </Link>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1180, margin: '0 auto', padding: '24px 20px 64px' }}>
        <Suspense fallback={<div className="skeleton" style={{ height: 420, borderRadius: 18 }} />}>
          <DoctorDirectoryClient initialDoctors={doctors} />
        </Suspense>
      </main>
    </div>
  );
}
