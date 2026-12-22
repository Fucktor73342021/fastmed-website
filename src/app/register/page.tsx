'use client';

import React, { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { sanitizeRedirectPath } from '@/lib/doctorTypes';
import UnifiedOtpAuth from '@/components/auth/UnifiedOtpAuth';

function RegisterPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();

  const redirectTo = sanitizeRedirectPath(searchParams.get('redirect'), '/doctor');

  useEffect(() => {
    if (!loading && user?.uid) {
      router.replace(redirectTo);
    }
  }, [loading, user, redirectTo, router]);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(155deg, #f8fafc 0%, #eff6ff 55%, #f0fdf4 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px 16px',
      fontFamily: 'var(--font-sans, Inter, sans-serif)',
    }}>
      <div style={{ width: '100%', maxWidth: 440 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <div style={{
              width: 38,
              height: 38,
              borderRadius: 11,
              background: 'linear-gradient(135deg, #1a6bcc, #0077b6)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
              fontSize: 18,
              boxShadow: '0 4px 14px rgba(26,107,204,0.28)',
            }}>
              F
            </div>
            <div>
              <div style={{ fontWeight: 900, fontSize: 17, color: '#0f172a', lineHeight: 1.1 }}>FlashMed</div>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Doctor Appointments</div>
            </div>
          </Link>
          <Link href="/login" style={{ fontSize: 13, fontWeight: 700, color: '#1a6bcc', textDecoration: 'none' }}>
            Sign In →
          </Link>
        </div>

        <div style={{
          background: '#fff',
          borderRadius: 20,
          border: '1px solid #e2e8f0',
          boxShadow: '0 14px 40px rgba(15,23,42,0.08)',
          padding: '28px 24px',
        }}>
          <UnifiedOtpAuth
            initialMode="register"
            onSuccess={() => router.replace(redirectTo)}
          />
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#f8fafc' }} />}>
      <RegisterPageContent />
    </Suspense>
  );
}
