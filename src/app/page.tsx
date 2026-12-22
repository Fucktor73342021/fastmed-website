import React from 'react';
import { fetchAllDoctorsSSR } from '@/lib/doctorServer';
import LandingHomeClient from '@/components/LandingHomeClient';

export const revalidate = 180;

export default async function HomePage() {
  const doctors = await fetchAllDoctorsSSR(180);
  return <LandingHomeClient initialDoctors={doctors} />;
}
