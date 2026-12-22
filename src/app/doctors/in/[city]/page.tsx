import React from 'react';
import type { Metadata } from 'next';
import { fetchAllDoctorsSSR } from '@/lib/doctorServer';
import {
  buildDoctorTaxonomy,
  deslugifySeo,
  matchesDoctorCitySlug,
  slugifySeo,
} from '@/lib/doctorTaxonomy';
import DoctorSeoHubView from '@/components/doctors/DoctorSeoHubView';

export const revalidate = 300;
export const dynamicParams = true;

interface PageProps {
  params: Promise<{ city: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { city } = await params;
  const citySlug = slugifySeo(city);
  const doctors = await fetchAllDoctorsSSR(300);
  const matched = doctors.filter((d) => matchesDoctorCitySlug(d, citySlug));
  const cityName = deslugifySeo(citySlug);
  const canonical = `https://flashmed.in/doctors/in/${encodeURIComponent(citySlug)}`;

  if (matched.length === 0) {
    return {
      title: `Doctors in ${cityName}`,
      robots: { index: false, follow: true },
      alternates: { canonical },
    };
  }

  return {
    title: `Best Doctors in ${cityName} (${matched.length} Verified) — Book OPD Online`,
    description: `Find & book top verified doctors and clinics in ${cityName} on FlashMed. Compare specialists, view real-time OPD queue slots, and reserve your token online or on Android.`,
    keywords: [
      `doctors in ${cityName}`,
      `best doctor in ${cityName}`,
      `book doctor in ${cityName}`,
      `${cityName} clinic appointment`,
      `${cityName} flashmed`,
    ],
    alternates: { canonical },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-snippet': -1 } },
    openGraph: {
      title: `Best Doctors in ${cityName} — FlashMed`,
      description: `Compare ${matched.length} verified doctors in ${cityName} and book OPD appointments online.`,
      url: canonical,
      siteName: 'FlashMed',
      type: 'website',
    },
  };
}

export default async function DoctorsByCityPage({ params }: PageProps) {
  const { city } = await params;
  const citySlug = slugifySeo(city);
  const allDoctors = await fetchAllDoctorsSSR(300);
  const matched = allDoctors.filter((d) => matchesDoctorCitySlug(d, citySlug));
  const cityName = deslugifySeo(citySlug);
  const taxonomy = buildDoctorTaxonomy(matched);
  const globalTaxonomy = buildDoctorTaxonomy(allDoctors);
  const canonical = `https://flashmed.in/doctors/in/${encodeURIComponent(citySlug)}`;

  return (
    <DoctorSeoHubView
      canonicalUrl={canonical}
      badgeText={`VERIFIED DOCTORS IN ${cityName.toUpperCase()}`}
      h1={`Best Doctors in ${cityName} (${matched.length} Verified Specialists)`}
      subtitle={`Browse clinics and verified specialists in ${cityName}. Choose your doctor, check available OPD dates, and reserve your queue token online cleanly on web or the FlashMed Android app.`}
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Doctors', href: '/doctors' },
        { label: `Doctors in ${cityName}` },
      ]}
      doctors={matched}
      relatedLinksTitle={`Specialists Available in ${cityName}`}
      relatedLinks={taxonomy.specialties.map((s) => ({
        label: `${s.name} in ${cityName}`,
        href: `/doctors/in/${encodeURIComponent(citySlug)}/${encodeURIComponent(s.slug)}`,
        count: s.count,
      }))}
      secondaryLinksTitle="Browse Doctors in Other Cities"
      secondaryLinks={globalTaxonomy.cities
        .filter((c) => c.slug !== citySlug)
        .slice(0, 14)
        .map((c) => ({
          label: `Doctors in ${c.name} (${c.count})`,
          href: `/doctors/in/${encodeURIComponent(c.slug)}`,
        }))}
      faqs={[
        {
          question: `How can I book a doctor appointment in ${cityName} without downloading the app?`,
          answer: `Open any doctor profile in ${cityName} on FlashMed Web, pick an open OPD date and queue token, verify your mobile number via 1-step OTP, and confirm your appointment immediately in your browser.`,
        },
        {
          question: `How many doctors are currently bookable in ${cityName} on FlashMed?`,
          answer: `${matched.length} verified doctors across ${taxonomy.specialties.length} specialties are currently listed for clinic visits and OPD queue booking in ${cityName}.`,
        },
      ]}
    />
  );
}
