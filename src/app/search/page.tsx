'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import DoctorDirectoryClient from '@/components/doctors/DoctorDirectoryClient';

function SearchClientWrapper() {
  const sp = useSearchParams();
  const q = sp.get('q') || '';
  const specialty = sp.get('specialty') || 'All';

  return (
    <DoctorDirectoryClient
      initialQuery={q}
      initialSpecialty={specialty}
      title="Search Verified Doctors & Clinics"
      subtitle="Instant OPD slot booking by doctor name, symptom, specialty, clinic, or 10-character Doctor ID"
    />
  );
}

export default function SearchPage() {
  const { user } = useAuth();

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', color: '#0f172a', fontFamily: 'var(--font-sans, Inter, sans-serif)' }}>
      <header style={{
        background: '#fff',
        borderBottom: '1px solid #e2e8f0',
        position: 'sticky',
        top: 0,
        zIndex: 40,
      }}>
        <div style={{
          maxWidth: 1180,
          margin: '0 auto',
          padding: '12px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <div style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'linear-gradient(135deg, #1a6bcc, #0077b6)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
              fontSize: 17,
            }}>
              F
            </div>
            <div>
              <div style={{ fontWeight: 900, fontSize: 16, color: '#0f172a', lineHeight: 1.1 }}>FlashMed</div>
              <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>Doctor Search</div>
            </div>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link href="/doctors" style={{ fontSize: 13.5, fontWeight: 700, color: '#475569', textDecoration: 'none' }}>
              All Doctors
            </Link>
            <Link
              href={user?.uid ? '/appointments' : '/login'}
              style={{
                padding: '8px 14px',
                borderRadius: 10,
                background: '#1a6bcc',
                color: '#fff',
                fontSize: 13,
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              {user?.uid ? 'My Appointments' : 'Sign In / OTP'}
            </Link>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1180, margin: '0 auto', padding: '24px 20px 64px' }}>
        <Suspense fallback={<div className="skeleton" style={{ height: 420, borderRadius: 18 }} />}>
          <SearchClientWrapper />
        </Suspense>
      </main>
    </div>
  );
}
