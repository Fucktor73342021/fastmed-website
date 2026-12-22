import React from 'react';
import type { Metadata } from 'next';
import { fetchAllDoctorsSSR } from '@/lib/doctorServer';
import {
  buildDoctorTaxonomy,
  deslugifySeo,
  matchesDoctorCitySlug,
  matchesDoctorSpecialtySlug,
  slugifySeo,
} from '@/lib/doctorTaxonomy';
import DoctorSeoHubView from '@/components/doctors/DoctorSeoHubView';

export const revalidate = 300;
export const dynamicParams = true;

interface PageProps {
  params: Promise<{ city: string; specialty: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { city, specialty } = await params;
  const citySlug = slugifySeo(city);
  const specSlug = slugifySeo(specialty);
  const allDoctors = await fetchAllDoctorsSSR(300);
  const matched = allDoctors.filter(
    (d) => matchesDoctorCitySlug(d, citySlug) && matchesDoctorSpecialtySlug(d, specSlug),
  );
  const cityName = deslugifySeo(citySlug);
  const specName = matched[0]?.specialty || deslugifySeo(specSlug);
  const canonical = `https://flashmed.in/doctors/in/${encodeURIComponent(citySlug)}/${encodeURIComponent(specSlug)}`;

  if (matched.length === 0) {
    return {
      title: `Best ${specName} in ${cityName}`,
      robots: { index: false, follow: true },
      alternates: { canonical },
    };
  }

  return {
    title: `Best ${specName} in ${cityName} — Compare & Book OPD Online`,
    description: `Book confirmed OPD appointments with top ${specName} doctors in ${cityName} (${matched.map((d) => d.name).slice(0, 3).join(', ')}). Check fees, clinic timings, and live queue slots on FlashMed.`,
    keywords: [
      `best ${specName} in ${cityName}`,
      `${specName} in ${cityName}`,
      `${specName} near ${cityName}`,
      `${cityName} ${specName} appointment`,
      `${specName} ${cityName} flashmed`,
      ...matched.slice(0, 5).map((d) => `${d.name} ${cityName}`),
    ],
    alternates: { canonical },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-snippet': -1 } },
    openGraph: {
      title: `Best ${specName} in ${cityName} — FlashMed`,
      description: `Compare ${matched.length} verified ${specName} specialists in ${cityName} and book OPD appointments online.`,
      url: canonical,
      siteName: 'FlashMed',
      type: 'website',
    },
  };
}

export default async function DoctorsByCitySpecialtyPage({ params }: PageProps) {
  const { city, specialty } = await params;
  const citySlug = slugifySeo(city);
  const specSlug = slugifySeo(specialty);
  const allDoctors = await fetchAllDoctorsSSR(300);

  const cityDoctors = allDoctors.filter((d) => matchesDoctorCitySlug(d, citySlug));
  const matched = cityDoctors.filter((d) => matchesDoctorSpecialtySlug(d, specSlug));

  const cityName = deslugifySeo(citySlug);
  const specName = matched[0]?.specialty || deslugifySeo(specSlug);
  const cityTaxonomy = buildDoctorTaxonomy(cityDoctors);
  const canonical = `https://flashmed.in/doctors/in/${encodeURIComponent(citySlug)}/${encodeURIComponent(specSlug)}`;

  return (
    <DoctorSeoHubView
      canonicalUrl={canonical}
      badgeText={`${specName.toUpperCase()} IN ${cityName.toUpperCase()}`}
      h1={`Best ${specName} Doctors in ${cityName} (${matched.length} Verified)`}
      subtitle={`Compare verified ${specName} doctors practicing in ${cityName}. Check clinic locations, consultation fees, and book your OPD token online directly on web or Android.`}
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'Doctors', href: '/doctors' },
        { label: cityName, href: `/doctors/in/${encodeURIComponent(citySlug)}` },
        { label: specName },
      ]}
      doctors={matched}
      relatedLinksTitle={`Other Specialists in ${cityName}`}
      relatedLinks={cityTaxonomy.specialties
        .filter((s) => s.slug !== specSlug)
        .slice(0, 14)
        .map((s) => ({
          label: `${s.name} in ${cityName}`,
          href: `/doctors/in/${encodeURIComponent(citySlug)}/${encodeURIComponent(s.slug)}`,
          count: s.count,
        }))}
      secondaryLinksTitle={`All ${specName} Doctors Across Cities`}
      secondaryLinks={[
        { label: `View all ${specName} specialists →`, href: `/doctors/specialty/${encodeURIComponent(specSlug)}` },
        { label: `All Doctors in ${cityName}`, href: `/doctors/in/${encodeURIComponent(citySlug)}` },
      ]}
      faqs={[
        {
          question: `Which ${specName} doctors are available in ${cityName} on FlashMed?`,
          answer:
            matched.length > 0
              ? `Verified ${specName} specialists available in ${cityName} include ${matched
                  .slice(0, 5)
                  .map((d) => `${d.name}${d.clinicName ? ` (${d.clinicName})` : ''}`)
                  .join(', ')}.`
              : `Check FlashMed's full doctor directory to explore nearby ${specName} specialists.`,
        },
        {
          question: `Can I book a ${specName} in ${cityName} without installing the app?`,
          answer: `Yes. Click any ${specName} doctor above, pick an open date and queue slot, complete quick OTP verification, and get your confirmed OPD token directly on FlashMed Web.`,
        },
      ]}
    />
  );
}
