import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchDoctorProfileSSR } from '@/lib/doctorServer';
import { buildDoctorJsonLd, buildDoctorMetadata } from '@/lib/doctorSeo';
import { safeJsonLd } from '@/lib/doctorTypes';
import DoctorProfileView from '@/components/doctors/DoctorProfileView';

// On-demand ISR: caches each visited doctor profile for 60s without triggering
// 200 concurrent backend requests that hit public rate limits during `next build`.
export const revalidate = 60;
export const dynamicParams = true;

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const { doctor } = await fetchDoctorProfileSSR(id, 60);
  if (!doctor) {
    return {
      title: 'Doctor Profile Not Found',
      robots: { index: false, follow: false },
    };
  }
  return buildDoctorMetadata(doctor, { isCanonicalPage: true });
}

export default async function DoctorPublicProfilePage({ params }: PageProps) {
  const { id } = await params;
  const { doctor, clinics } = await fetchDoctorProfileSSR(id, 60);

  if (!doctor) {
    notFound();
  }

  const structuredData = buildDoctorJsonLd(doctor, clinics);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(structuredData) }}
      />
      <DoctorProfileView
        doctor={doctor}
        clinics={clinics}
        autoBook={false}
        isDeepLinkRoute={false}
        canonicalSlugId={doctor.id}
      />
    </>
  );
}
