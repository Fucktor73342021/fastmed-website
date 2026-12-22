'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiRequest } from '@/lib/api';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<'phone' | 'otp' | 'done'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const cleanPhone = phone.replace(/\D/g, '').slice(-10);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{10}$/.test(cleanPhone)) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await apiRequest('/api/proxy/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ phone: cleanPhone, purpose: 'forgot_password', mode: 'login' }),
      });
      setStep('otp');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send reset OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(otp.trim())) {
      setError('Enter valid OTP');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await apiRequest('/api/proxy/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ phone: cleanPhone, otp: otp.trim(), newPassword }),
      });
      setStep('done');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(155deg, #f8fafc 0%, #eff6ff 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px 16px',
    }}>
      <div style={{
        width: '100%',
        maxWidth: 420,
        background: '#fff',
        borderRadius: 20,
        border: '1px solid #e2e8f0',
        padding: 28,
        boxShadow: '0 14px 40px rgba(15,23,42,0.08)',
      }}>
        <div style={{ marginBottom: 16 }}>
          <span style={{ fontSize: 12, fontWeight: 800, color: '#1a6bcc' }}>TIP: NO PASSWORD NEEDED</span>
          <h1 style={{ fontSize: 22, fontWeight: 900, color: '#0f172a', marginTop: 4 }}>Reset Password or Use OTP</h1>
          <p style={{ fontSize: 13.5, color: '#64748b', marginTop: 4 }}>
            You can always sign in instantly with mobile OTP on FlashMed without a password.
          </p>
        </div>

        <Link
          href="/login"
          style={{
            display: 'block',
            textAlign: 'center',
            padding: '11px 16px',
            borderRadius: 10,
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            color: '#1d4ed8',
            fontWeight: 800,
            fontSize: 14,
            textDecoration: 'none',
            marginBottom: 20,
          }}
        >
          Sign In Instantly with OTP →
        </Link>

        {error && (
          <div style={{
            padding: '10px 12px',
            borderRadius: 10,
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            fontSize: 13,
            marginBottom: 14,
          }}>
            {error}
          </div>
        )}

        {step === 'phone' && (
          <form onSubmit={(e) => void handleSendOtp(e)} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              type="tel"
              maxLength={10}
              placeholder="10-digit mobile number"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              style={{ padding: '11px 14px', borderRadius: 10, border: '1.5px solid #cbd5e1', fontSize: 15 }}
            />
            <button
              type="submit"
              disabled={loading}
              style={{ padding: '12px 16px', borderRadius: 10, border: 'none', background: '#0f172a', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
            >
              {loading ? 'Sending OTP...' : 'Send Reset OTP'}
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={(e) => void handleReset(e)} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <input
              type="text"
              maxLength={6}
              placeholder="Enter OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              style={{ padding: '11px 14px', borderRadius: 10, border: '1.5px solid #cbd5e1', fontSize: 15 }}
            />
            <input
              type="password"
              placeholder="New password (min 6 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              style={{ padding: '11px 14px', borderRadius: 10, border: '1.5px solid #cbd5e1', fontSize: 15 }}
            />
            <button
              type="submit"
              disabled={loading}
              style={{ padding: '12px 16px', borderRadius: 10, border: 'none', background: '#1a6bcc', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
            >
              {loading ? 'Updating...' : 'Reset Password'}
            </button>
          </form>
        )}

        {step === 'done' && (
          <div style={{ textAlign: 'center' }}>
            <p style={{ color: '#15803d', fontWeight: 700, marginBottom: 14 }}>Password updated successfully!</p>
            <button
              type="button"
              onClick={() => router.replace('/login')}
              style={{ width: '100%', padding: '12px 16px', borderRadius: 10, border: 'none', background: '#1a6bcc', color: '#fff', fontWeight: 800, cursor: 'pointer' }}
            >
              Go to Sign In
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
