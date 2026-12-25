import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { fetchDoctorProfileSSR } from '@/lib/doctorServer';
import { buildDoctorJsonLd, buildDoctorMetadata } from '@/lib/doctorSeo';
import { safeJsonLd } from '@/lib/doctorTypes';
import DoctorProfileView from '@/components/doctors/DoctorProfileView';

export const revalidate = 120;

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const { doctor, clinics, upcomingDates } = await fetchDoctorProfileSSR(id, 120);
  if (!doctor) {
    return {
      title: 'Doctor Profile — Book Online',
      description: 'View doctor profile, OPD schedule, and book your appointment online on FlashMed.',
      robots: { index: false, follow: true },
    };
  }
  return buildDoctorMetadata(doctor, { isCanonicalPage: false, clinics, upcomingDates });
}

export default async function DoctorShareLinkPage({ params }: PageProps) {
  const { id } = await params;
  const { doctor, clinics, upcomingDates, nextDateSlots } = await fetchDoctorProfileSSR(id, 120);

  if (!doctor) {
    return (
      <div style={{
        minHeight: '100vh',
        background: '#f8fafc',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}>
        <div style={{
          maxWidth: 440,
          width: '100%',
          background: '#fff',
          borderRadius: 20,
          border: '1px solid #e2e8f0',
          padding: 28,
          textAlign: 'center',
        }}>
          <div style={{ fontSize: 44, marginBottom: 12 }}>🩺</div>
          <h1 style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', marginBottom: 8 }}>
            Doctor profile unavailable
          </h1>
          <p style={{ fontSize: 14, color: '#64748b', lineHeight: 1.55, marginBottom: 20 }}>
            This doctor link may be outdated or inactive. Search our verified directory to find active clinics near you.
          </p>
          <Link
            href="/doctors"
            style={{
              display: 'block',
              padding: '12px 18px',
              borderRadius: 12,
              background: '#1a6bcc',
              color: '#fff',
              fontWeight: 800,
              textDecoration: 'none',
            }}
          >
            Browse All Doctors →
          </Link>
        </div>
      </div>
    );
  }

  const structuredData = buildDoctorJsonLd(doctor, clinics, upcomingDates, nextDateSlots);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }}
      />
      <DoctorProfileView
        doctor={doctor}
        clinics={clinics}
        upcomingDates={upcomingDates}
        nextDateSlots={nextDateSlots}
        autoBook={false}
        isDeepLinkRoute={true}
        canonicalSlugId={doctor.id}
      />
    </>
  );
}
