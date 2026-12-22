import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Search Doctors & Clinics Near You — Book OPD Online',
  description:
    'Search verified doctors by name, specialty, symptoms, clinic location, or Doctor Code. Book confirmed OPD tokens directly online on FlashMed.',
  keywords: [
    'search doctor online',
    'find doctor near me',
    'book clinic appointment',
    'OPD token booking',
    'FlashMed doctor search',
  ],
  openGraph: {
    title: 'Search Doctors & Clinics — FlashMed',
    description: 'Find verified doctors and book instant OPD slots online.',
    url: 'https://flashmed.in/search',
    siteName: 'FlashMed',
    type: 'website',
  },
  alternates: {
    canonical: 'https://flashmed.in/search',
  },
};

export default function SearchLayout({ children }: { children: React.ReactNode }) {
  return children;
}
