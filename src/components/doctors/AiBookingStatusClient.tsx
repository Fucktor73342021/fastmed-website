'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { formatSlotDateDisplay, formatTime12h } from '@/lib/doctorTypes';
import { FLASHMED_ANDROID_APP_URL } from '@/lib/doctorTaxonomy';

interface BookingStatusData {
  success?: boolean;
  referenceCode?: string;
  bookingId?: string;
  status?: string;
  doctorId?: string;
  doctorName?: string;
  clinicName?: string;
  slotDate?: string;
  slotTime?: string;
  patientName?: string;
  maskedPhone?: string;
  bookingMode?: string;
  amountPaid?: number;
  serialNumber?: number | null;
  provisionalSerial?: number | null;
  paymentUrl?: string | null;
  error?: string;
}

export default function AiBookingStatusClient({
  referenceCode,
  initialToken,
}: {
  referenceCode: string;
  initialToken?: string;
}) {
  const [phoneInput, setPhoneInput] = useState('');
  const [loading, setLoading] = useState(Boolean(initialToken));
  const [cancelling, setCancelling] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [data, setData] = useState<BookingStatusData | null>(null);

  const fetchStatus = useCallback(
    async (opts?: { phone?: string; token?: string }) => {
      setLoading(true);
      setErrorMsg('');
      try {
        const qs = new URLSearchParams({ referenceCode });
        if (opts?.token) qs.set('token', opts.token);
        if (opts?.phone) qs.set('patientPhone', opts.phone);
        const res = await fetch(`/api/ai/status?${qs.toString()}`, { cache: 'no-store' });
        const json = (await res.json().catch(() => ({}))) as BookingStatusData;
        if (!res.ok || !json.success) {
          setErrorMsg(json.error || 'Unable to verify this booking reference.');
          setData(null);
        } else {
          setData(json);
        }
      } catch {
        setErrorMsg('Network error loading booking status.');
      } finally {
        setLoading(false);
      }
    },
    [referenceCode],
  );

  useEffect(() => {
    if (!initialToken) return;
    const controller = new AbortController();
    const qs = new URLSearchParams({ referenceCode, token: initialToken });
    fetch(`/api/ai/status?${qs.toString()}`, {
      cache: 'no-store',
      signal: controller.signal,
    })
      .then((res) => res.json().then((json: BookingStatusData) => ({ ok: res.ok, json })).catch(() => ({ ok: false, json: {} as BookingStatusData })))
      .then(({ ok, json }) => {
        if (controller.signal.aborted) return;
        if (!ok || !json.success) {
          setErrorMsg(json.error || 'Unable to verify this booking reference.');
          setData(null);
        } else {
          setData(json);
        }
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setErrorMsg('Network error loading booking status.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [initialToken, referenceCode]);

  const handleVerifyPhone = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phoneInput.replace(/\D/g, '').slice(-10);
    if (digits.length !== 10) {
      setErrorMsg('Please enter the 10-digit mobile number used for this booking.');
      return;
    }
    fetchStatus({ phone: digits });
  };

  const handleCancel = async () => {
    if (!data) return;
    setCancelling(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/ai/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceCode,
          ...(initialToken ? { statusToken: initialToken } : {}),
          ...(phoneInput ? { patientPhone: phoneInput.replace(/\D/g, '').slice(-10) } : {}),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setErrorMsg(json.error || 'Unable to cancel booking.');
      } else {
        setData((prev) => (prev ? { ...prev, status: 'cancelled' } : prev));
      }
    } catch {
      setErrorMsg('Failed to cancel booking.');
    } finally {
      setCancelling(false);
    }
  };

  const isPaidPending = data?.status === 'awaiting_payment';
  const isCancelled = data?.status === 'cancelled' || data?.status === 'expired';

  return (
    <div style={{
      minHeight: '100vh',
      background: '#f8fafc',
      padding: '32px 16px 80px',
      fontFamily: 'var(--font-sans, Inter, sans-serif)',
    }}>
      <div style={{
        maxWidth: 520,
        margin: '0 auto',
        background: '#fff',
        borderRadius: 22,
        border: '1px solid #e2e8f0',
        padding: 24,
        boxShadow: '0 8px 30px rgba(15,23,42,0.06)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Link href="/doctors" style={{ textDecoration: 'none', fontWeight: 900, fontSize: 18, color: '#0f172a' }}>
            FlashMed AI Pass
          </Link>
          <span style={{
            padding: '4px 10px',
            borderRadius: 999,
            background: '#eff6ff',
            color: '#1d4ed8',
            fontSize: 12,
            fontWeight: 800,
          }}>
            {referenceCode}
          </span>
        </div>

        {loading && (
          <p style={{ color: '#475569', fontSize: 14, fontWeight: 600 }}>Checking live booking status...</p>
        )}

        {!loading && !data && (
          <form onSubmit={handleVerifyPhone} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h1 style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', margin: 0 }}>
              View Your OPD Token &amp; Payment Status
            </h1>
            <p style={{ fontSize: 13.5, color: '#64748b', lineHeight: 1.5, margin: 0 }}>
              Enter the 10-digit patient mobile number to verify booking reference <strong>{referenceCode}</strong>.
            </p>
            <input
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="10-digit mobile number"
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                border: '1.5px solid #cbd5e1',
                fontSize: 15,
              }}
            />
            {errorMsg && (
              <div style={{ color: '#b91c1c', fontSize: 13, fontWeight: 600 }}>{errorMsg}</div>
            )}
            <button
              type="submit"
              style={{
                padding: '12px 18px',
                borderRadius: 12,
                border: 'none',
                background: '#1a6bcc',
                color: '#fff',
                fontWeight: 800,
                fontSize: 14.5,
                cursor: 'pointer',
              }}
            >
              Verify &amp; Open Pass
            </button>
          </form>
        )}

        {data && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{
              padding: 16,
              borderRadius: 16,
              background: isCancelled ? '#fef2f2' : isPaidPending ? '#fffbeb' : '#ecfdf5',
              border: `1px solid ${isCancelled ? '#fecaca' : isPaidPending ? '#fde68a' : '#a7f3d0'}`,
            }}>
              <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', color: '#475569' }}>
                Status: {String(data.status || '').replace(/_/g, ' ')}
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, color: '#0f172a', marginTop: 4 }}>
                {isCancelled
                  ? `Booking ${String(data.status || 'cancelled')}`
                  : data.serialNumber
                    ? `Confirmed Token #${data.serialNumber}`
                    : data.provisionalSerial
                      ? `Provisional Hold #${data.provisionalSerial}`
                      : referenceCode}
              </div>
              {data.doctorName && (
                <div style={{ fontSize: 14.5, fontWeight: 700, color: '#1e293b', marginTop: 6 }}>
                  {data.doctorName} · {data.clinicName || 'Clinic'}
                </div>
              )}
              {data.slotDate && (
                <div style={{ fontSize: 13.5, color: '#475569', marginTop: 4 }}>
                  OPD: {formatSlotDateDisplay(data.slotDate)}{data.slotTime ? ` · ${formatTime12h(data.slotTime)}` : ''}
                </div>
              )}
              {data.patientName && (
                <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
                  Patient: {data.patientName} ({data.maskedPhone})
                </div>
              )}
            </div>

            {errorMsg && (
              <div style={{ color: '#b91c1c', fontSize: 13, fontWeight: 600 }}>{errorMsg}</div>
            )}

            {isPaidPending && data.paymentUrl && (
              <a
                href={data.paymentUrl}
                style={{
                  display: 'block',
                  textAlign: 'center',
                  padding: '13px 18px',
                  borderRadius: 12,
                  background: '#059669',
                  color: '#fff',
                  fontWeight: 900,
                  fontSize: 15,
                  textDecoration: 'none',
                }}
              >
                Complete 1-Tap PayU Payment Now →
              </a>
            )}

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {data.doctorId && (
                <Link
                  href={`/doctors/${encodeURIComponent(data.doctorId)}`}
                  style={{
                    flex: 1,
                    textAlign: 'center',
                    padding: '11px 14px',
                    borderRadius: 12,
                    border: '1px solid #cbd5e1',
                    color: '#0f172a',
                    fontWeight: 700,
                    fontSize: 13.5,
                    textDecoration: 'none',
                  }}
                >
                  View Doctor Profile
                </Link>
              )}
              {!isCancelled && data.status !== 'completed' && (
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleCancel}
                  style={{
                    padding: '11px 14px',
                    borderRadius: 12,
                    border: '1px solid #fecaca',
                    background: '#fff',
                    color: '#dc2626',
                    fontWeight: 700,
                    fontSize: 13.5,
                    cursor: 'pointer',
                  }}
                >
                  {cancelling ? 'Cancelling...' : 'Cancel Slot'}
                </button>
              )}
            </div>

            <a
              href={FLASHMED_ANDROID_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'block',
                textAlign: 'center',
                padding: '11px 16px',
                borderRadius: 12,
                background: '#0f172a',
                color: '#fff',
                fontWeight: 800,
                fontSize: 13.5,
                textDecoration: 'none',
              }}
            >
              Download Android App for Live Queue Updates
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
