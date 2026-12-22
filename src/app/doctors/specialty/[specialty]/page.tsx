import React from 'react';
import type { Metadata } from 'next';
import { fetchAllDoctorsSSR } from '@/lib/doctorServer';
import {
  buildDoctorTaxonomy,
  deslugifySeo,
  matchesDoctorSpecialtySlug,
  slugifySeo,
} from '@/lib/doctorTaxonomy';
import DoctorSeoHubView from '@/components/doctors/DoctorSeoHubView';

export const revalidate = 300;
export const dynamicParams = true;

interface PageProps {
  params: Promise<{ specialty: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { specialty } = await params;
  const specSlug = slugifySeo(specialty);
  const allDoctors = await fetchAllDoctorsSSR(300);
  const matched = allDoctors.filter((d) => matchesDoctorSpecialtySlug(d, specSlug));
  const specName = matched[0]?.specialty || deslugifySeo(specSlug);
  const canonical = `https://flashmed.in/doctors/specialty/${encodeURIComponent(specSlug)}`;

  if (matched.length === 0) {
    return {
      title: `Best ${specName} Doctors`,
      robots: { index: false, follow: true },
      alternates: { canonical },
    };
  }

  return {
    title: `Best ${specName} Doctors (${matched.length} Verified) — Book OPD Online`,
    description: `Find & book experienced ${specName} doctors across verified clinics on FlashMed. View fees, qualifications, clinic addresses, and book OPD slots online.`,
    keywords: [
      `best ${specName}`,
      `${specName} near me`,
      `book ${specName} online`,
      `${specName} flashmed`,
    ],
    alternates: { canonical },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-snippet': -1 } },
  };
}

export default async function DoctorsBySpecialtyPage({ params }: PageProps) {
  const { specialty } = await params;
  const specSlug = slugifySeo(specialty);
  const allDoctors = await fetchAllDoctorsSSR(300);
  const matched = allDoctors.filter((d) => matchesDoctorSpecialtySlug(d, specSlug));
  const specName = matched[0]?.specialty || deslugifySeo(specSlug);
  const taxonomy = buildDoctorTaxonomy(matched);
  const canonical = `https://flashmed.in/doctors/specialty/${encodeURIComponent(specSlug)}`;

  return (
    <DoctorSeoHubView
      canonicalUrl={canonical}
      badgeText={`VERIFIED ${specName.toUpperCase()} DOCTORS`}
      h1={`Best ${specName} Doctors (${matched.length} Specialists)`}
      subtitle={`Browse all verified ${specName} specialists on FlashMed. Select your preferred city or book an OPD token online instantly.`}
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Doctors', href: '/doctors' },
        { label: specName },
      ]}
      doctors={matched}
      relatedLinksTitle={`${specName} Doctors by City`}
      relatedLinks={taxonomy.cities.map((c) => ({
        label: `${specName} in ${c.name}`,
        href: `/doctors/in/${encodeURIComponent(c.slug)}/${encodeURIComponent(specSlug)}`,
        count: c.count,
      }))}
      secondaryLinksTitle="Other Medical Specialties"
      secondaryLinks={buildDoctorTaxonomy(allDoctors)
        .specialties.filter((s) => s.slug !== specSlug)
        .slice(0, 14)
        .map((s) => ({
          label: `${s.name} (${s.count})`,
          href: `/doctors/specialty/${encodeURIComponent(s.slug)}`,
        }))}
      faqs={[
        {
          question: `How do I book a ${specName} consultation on FlashMed?`,
          answer: `Pick a ${specName} specialist or city page above, choose an available OPD date and queue slot, sign in with OTP, and get instant confirmation.`,
        },
      ]}
    />
  );
}
