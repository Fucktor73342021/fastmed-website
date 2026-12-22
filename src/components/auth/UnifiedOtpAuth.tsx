'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuth, type UserData } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';

type AuthStep = 'phone' | 'otp' | 'name' | 'password';

interface UnifiedOtpAuthProps {
  title?: string;
  subtitle?: string;
  initialMode?: 'otp' | 'register';
  compact?: boolean;
  onSuccess: (authedUser?: UserData) => void;
  onCancel?: () => void;
}

export default function UnifiedOtpAuth({
  title,
  subtitle,
  initialMode = 'otp',
  compact = false,
  onSuccess,
  onCancel,
}: UnifiedOtpAuthProps) {
  const { applyAuthSession } = useAuth();

  const [step, setStep] = useState<AuthStep>('phone');
  const [phone, setPhone] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const t = setTimeout(() => setResendSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendSeconds]);

  const cleanPhone = phone.replace(/\D/g, '').slice(-10);

  const handleSendOtp = async (e?: React.FormEvent, isResend = false) => {
    if (e) e.preventDefault();
    setError('');
    setInfo('');

    if (!/^[6-9]\d{9}$/.test(cleanPhone) && !/^\d{10}$/.test(cleanPhone)) {
      setError('Enter a valid 10-digit Indian mobile number');
      return;
    }

    setLoading(true);
    try {
      const endpoint = isResend ? '/api/proxy/auth/resend-otp' : '/api/proxy/auth/send-otp';
      await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({ phone: cleanPhone, mode: 'login', purpose: 'login' }),
      });
      if (!mountedRef.current) return;
      setStep('otp');
      setResendSeconds(30);
      setOtpDigits(['', '', '', '', '', '']);
      setInfo(`6-digit OTP sent to +91 ${cleanPhone}`);
      setTimeout(() => otpInputRefs.current[0]?.focus(), 80);
    } catch (err: unknown) {
      if (!mountedRef.current) return;
      const eObj = err as Error & { retryAfter?: number };
      setError(eObj.message || 'Could not send OTP. Please try again.');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const digitsOnly = value.replace(/\D/g, '');
    if (digitsOnly.length > 1) {
      // Handle autofill or paste of 6 digits into one input box
      const chars = digitsOnly.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setOtpDigits(next);
      setError('');
      const focusIdx = Math.min(5, chars.length);
      otpInputRefs.current[focusIdx]?.focus();
      if (chars.length === 6) {
        void submitOtp(next.join(''));
      }
      return;
    }

    const next = [...otpDigits];
    next[index] = digitsOnly;
    setOtpDigits(next);
    setError('');
    if (digitsOnly && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const submitOtp = async (overrideCode?: string) => {
    const code = (overrideCode || otpDigits.join('')).replace(/\D/g, '');
    if (code.length < 4) {
      setError('Please enter the 6-digit OTP sent to your mobile');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{
        success: boolean;
        exists: boolean;
        token?: string;
        firebaseToken?: string | null;
        role?: string;
        user?: {
          uid: string;
          name: string;
          phone: string;
          role?: string;
          isSubscribed?: boolean;
          subscriptionExpiresAt?: string | null;
        };
      }>('/api/proxy/auth/verify-otp-unified', {
        method: 'POST',
        body: JSON.stringify({ phone: cleanPhone, otp: code }),
      });

      if (!mountedRef.current) return;

      if (data.exists && data.token && data.user) {
        const authed = await applyAuthSession({
          token: data.token,
          firebaseToken: data.firebaseToken,
          user: data.user,
        });
        onSuccess(authed);
      } else {
        setStep('name');
        setInfo('Phone verified! Enter your name to complete your patient profile.');
      }
    } catch (err: unknown) {
      if (!mountedRef.current) return;
      const eObj = err as Error;
      setError(eObj.message || 'Incorrect or expired OTP. Please try again.');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = fullName.trim();
    if (cleanedName.length < 2) {
      setError('Please enter your full name (at least 2 characters)');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{
        success: boolean;
        token: string;
        firebaseToken?: string | null;
        user: {
          uid: string;
          name: string;
          phone: string;
          role?: string;
          isSubscribed?: boolean;
          subscriptionExpiresAt?: string | null;
        };
      }>('/api/proxy/auth/register-otp', {
        method: 'POST',
        body: JSON.stringify({ phone: cleanPhone, name: cleanedName }),
      });

      if (!mountedRef.current) return;
      const authed = await applyAuthSession({
        token: data.token,
        firebaseToken: data.firebaseToken,
        user: data.user,
      });
      onSuccess(authed);
    } catch (err: unknown) {
      if (!mountedRef.current) return;
      const eObj = err as Error;
      setError(eObj.message || 'Registration failed. Please try again.');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\d{10}$/.test(cleanPhone)) {
      setError('Enter a valid 10-digit phone number');
      return;
    }
    if (password.length < 6) {
      setError('Enter your password (at least 6 characters)');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest<{
        token: string;
        firebaseToken?: string | null;
        user: {
          uid: string;
          name: string;
          phone: string;
          role?: string;
        };
      }>('/api/proxy/auth/login', {
        method: 'POST',
        body: JSON.stringify({ phone: cleanPhone, password }),
      });
      if (!mountedRef.current) return;
      const authed = await applyAuthSession({
        token: data.token,
        firebaseToken: data.firebaseToken,
        user: data.user,
      });
      onSuccess(authed);
    } catch (err: unknown) {
      if (!mountedRef.current) return;
      const eObj = err as Error;
      setError(eObj.message || 'Invalid phone number or password');
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  const heading =
    title ||
    (step === 'otp'
      ? 'Verify OTP'
      : step === 'name'
        ? 'Complete Your Profile'
        : initialMode === 'register'
          ? 'Create Patient Account'
          : 'Continue with Mobile OTP');

  const subheading =
    subtitle ||
    (step === 'phone'
      ? 'Same instant OTP sign-in as the FlashMed app. Existing and new patients use one flow.'
      : step === 'otp'
        ? `Enter the verification code sent to +91 ${cleanPhone}`
        : step === 'name'
          ? 'Tell clinics the name to register under your phone number.'
          : 'Sign in with your legacy password or switch to instant OTP.');

  return (
    <div style={{ width: '100%' }}>
      {!compact && (
        <div style={{ marginBottom: 22 }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            borderRadius: 999,
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            color: '#1d4ed8',
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: '0.4px',
            marginBottom: 10,
          }}>
            FLASHMED PATIENT PORTAL
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 900, color: '#0f172a', marginBottom: 6, letterSpacing: '-0.4px' }}>
            {heading}
          </h2>
          <p style={{ fontSize: 14, color: '#64748b', lineHeight: 1.5 }}>{subheading}</p>
        </div>
      )}

      {compact && (
        <div style={{ marginBottom: 16 }}>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>{heading}</h3>
          <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.45 }}>{subheading}</p>
        </div>
      )}

      {error && (
        <div role="alert" style={{
          padding: '10px 14px',
          borderRadius: 10,
          background: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#b91c1c',
          fontSize: 13,
          fontWeight: 600,
          marginBottom: 14,
        }}>
          {error}
        </div>
      )}

      {info && !error && (
        <div style={{
          padding: '10px 14px',
          borderRadius: 10,
          background: '#ecfdf5',
          border: '1px solid #a7f3d0',
          color: '#047857',
          fontSize: 13,
          fontWeight: 600,
          marginBottom: 14,
        }}>
          {info}
        </div>
      )}

      {step === 'phone' && (
        <form onSubmit={(e) => void handleSendOtp(e, false)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label htmlFor="otp-phone-input" style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
              Mobile Number
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{
                padding: '0 14px',
                borderRadius: 10,
                border: '1.5px solid #e2e8f0',
                background: '#f8fafc',
                display: 'flex',
                alignItems: 'center',
                fontWeight: 700,
                fontSize: 14,
                color: '#0f172a',
                flexShrink: 0,
              }}>
                +91
              </div>
              <input
                id="otp-phone-input"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                  setError('');
                }}
                style={{
                  flex: 1,
                  padding: '12px 14px',
                  borderRadius: 10,
                  border: '1.5px solid #cbd5e1',
                  fontSize: 16,
                  fontWeight: 600,
                  color: '#0f172a',
                  outline: 'none',
                }}
                autoFocus
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || cleanPhone.length !== 10}
            style={{
              width: '100%',
              padding: '13px 18px',
              borderRadius: 10,
              border: 'none',
              background: cleanPhone.length === 10 ? '#1a6bcc' : '#94a3b8',
              color: '#fff',
              fontSize: 15,
              fontWeight: 800,
              cursor: cleanPhone.length === 10 && !loading ? 'pointer' : 'not-allowed',
              transition: 'background 150ms',
            }}
          >
            {loading ? 'Sending OTP...' : 'Send 6-Digit OTP →'}
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
            <button
              type="button"
              onClick={() => { setStep('password'); setError(''); setInfo(''); }}
              style={{
                background: 'none',
                border: 'none',
                color: '#64748b',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                padding: 0,
              }}
            >
              Sign in with password instead
            </button>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#64748b',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {step === 'otp' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitOtp();
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            {otpDigits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  otpInputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                maxLength={6}
                aria-label={`OTP digit ${idx + 1}`}
                value={digit}
                onChange={(e) => handleOtpChange(idx, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                style={{
                  width: '100%',
                  maxWidth: 50,
                  height: 52,
                  textAlign: 'center',
                  fontSize: 20,
                  fontWeight: 800,
                  borderRadius: 10,
                  border: digit ? '2px solid #1a6bcc' : '1.5px solid #cbd5e1',
                  background: digit ? '#eff6ff' : '#fff',
                  color: '#0f172a',
                  outline: 'none',
                }}
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={loading || otpDigits.join('').length < 4}
            style={{
              width: '100%',
              padding: '13px 18px',
              borderRadius: 10,
              border: 'none',
              background: '#1a6bcc',
              color: '#fff',
              fontSize: 15,
              fontWeight: 800,
              cursor: loading ? 'wait' : 'pointer',
              opacity: loading ? 0.75 : 1,
            }}
          >
            {loading ? 'Verifying OTP...' : 'Verify & Continue →'}
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
            <button
              type="button"
              onClick={() => {
                setStep('phone');
                setError('');
                setInfo('');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#1a6bcc',
                fontWeight: 700,
                cursor: 'pointer',
                padding: 0,
              }}
            >
              ← Change number
            </button>

            <button
              type="button"
              disabled={resendSeconds > 0 || loading}
              onClick={() => void handleSendOtp(undefined, true)}
              style={{
                background: 'none',
                border: 'none',
                color: resendSeconds > 0 ? '#94a3b8' : '#1a6bcc',
                fontWeight: 700,
                cursor: resendSeconds > 0 ? 'default' : 'pointer',
                padding: 0,
              }}
            >
              {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : 'Resend OTP'}
            </button>
          </div>
        </form>
      )}

      {step === 'name' && (
        <form onSubmit={(e) => void handleCompleteRegistration(e)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label htmlFor="otp-name-input" style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
              Your Full Name
            </label>
            <input
              id="otp-name-input"
              type="text"
              autoComplete="name"
              placeholder="e.g. Rajesh Kumar"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setError('');
              }}
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: 10,
                border: '1.5px solid #cbd5e1',
                fontSize: 15,
                fontWeight: 600,
                color: '#0f172a',
                outline: 'none',
              }}
              autoFocus
            />
          </div>

          <button
            type="submit"
            disabled={loading || fullName.trim().length < 2}
            style={{
              width: '100%',
              padding: '13px 18px',
              borderRadius: 10,
              border: 'none',
              background: '#16a34a',
              color: '#fff',
              fontSize: 15,
              fontWeight: 800,
              cursor: loading ? 'wait' : 'pointer',
            }}
          >
            {loading ? 'Creating Profile...' : 'Create Account & Continue →'}
          </button>
        </form>
      )}

      {step === 'password' && (
        <form onSubmit={(e) => void handlePasswordLogin(e)} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label htmlFor="pw-phone-input" style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
              Mobile Number
            </label>
            <input
              id="pw-phone-input"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit mobile number"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              style={{
                width: '100%',
                padding: '11px 14px',
                borderRadius: 10,
                border: '1.5px solid #cbd5e1',
                fontSize: 15,
              }}
            />
          </div>

          <div>
            <label htmlFor="pw-pass-input" style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 5 }}>
              Password
            </label>
            <input
              id="pw-pass-input"
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                width: '100%',
                padding: '11px 14px',
                borderRadius: 10,
                border: '1.5px solid #cbd5e1',
                fontSize: 15,
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '12px 18px',
              borderRadius: 10,
              border: 'none',
              background: '#1a6bcc',
              color: '#fff',
              fontSize: 15,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

          <button
            type="button"
            onClick={() => { setStep('phone'); setError(''); setInfo(''); }}
            style={{
              background: 'none',
              border: 'none',
              color: '#1a6bcc',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
              padding: '4px 0',
              textAlign: 'left',
            }}
          >
            ← Back to instant Mobile OTP
          </button>
        </form>
      )}

      <p style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 16, lineHeight: 1.5 }}>
        By continuing, you agree to FlashMed&apos;s{' '}
        <a href="/terms-and-conditions" style={{ color: '#64748b', textDecoration: 'underline' }}>Terms of Service</a>{' '}
        and{' '}
        <a href="/privacy-policy" style={{ color: '#64748b', textDecoration: 'underline' }}>Privacy Policy</a>.
      </p>
    </div>
  );
}
