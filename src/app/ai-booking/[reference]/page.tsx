import React from 'react';
import type { Metadata } from 'next';
import AiBookingStatusClient from '@/components/doctors/AiBookingStatusClient';

export const metadata: Metadata = {
  title: 'AI Appointment Pass & Payment Handoff — FlashMed',
  description: 'Check your FlashMed AI-booked OPD serial token or complete 1-tap payment.',
  robots: { index: false, follow: false },
};

interface PageProps {
  params: Promise<{ reference: string }>;
  searchParams: Promise<{ token?: string }>;
}

export default async function AiBookingStatusPage({ params, searchParams }: PageProps) {
  const { reference } = await params;
  const sp = await searchParams;
  const cleanRef = decodeURIComponent(String(reference || '')).trim().toUpperCase();
  const initialToken = typeof sp?.token === 'string' ? sp.token.trim() : undefined;

  return <AiBookingStatusClient referenceCode={cleanRef} initialToken={initialToken} />;
}
