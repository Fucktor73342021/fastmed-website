import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchDoctorProfileSSR } from '@/lib/doctorServer';
import { buildDoctorJsonLd, buildDoctorMetadata } from '@/lib/doctorSeo';
import { safeJsonLd } from '@/lib/doctorTypes';
import DoctorProfileView from '@/components/doctors/DoctorProfileView';

// On-demand ISR: caches each visited doctor profile for 120s without triggering
// 200 concurrent backend requests that hit public rate limits during `next build`.
export const revalidate = 120;
export const dynamicParams = true;

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const { doctor, clinics, upcomingDates } = await fetchDoctorProfileSSR(id, 120);
  if (!doctor) {
    return {
      title: 'Doctor Profile Not Found',
      robots: { index: false, follow: false },
    };
  }
  return buildDoctorMetadata(doctor, { isCanonicalPage: true, clinics, upcomingDates });
}

export default async function DoctorPublicProfilePage({ params }: PageProps) {
  const { id } = await params;
  const { doctor, clinics, upcomingDates, nextDateSlots } = await fetchDoctorProfileSSR(id, 120);

  if (!doctor) {
    notFound();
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
        isDeepLinkRoute={false}
        canonicalSlugId={doctor.id}
      />
    </>
  );
}
