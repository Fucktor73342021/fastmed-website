'use client';

import React, { Suspense } from 'react';
import DoctorDirectoryClient from '@/components/doctors/DoctorDirectoryClient';

export default function DashboardDoctorPage() {
  return (
    <div className="page-content">
      <Suspense fallback={<div className="skeleton" style={{ height: 360, borderRadius: 16 }} />}>
        <DoctorDirectoryClient
          enableBookingModal
          title="Find & Book Verified Doctors"
          subtitle="Choose a specialist, check 45-day OPD availability, and track your live queue token"
        />
      </Suspense>
    </div>
  );
}
