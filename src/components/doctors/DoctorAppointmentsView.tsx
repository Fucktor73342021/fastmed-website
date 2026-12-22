'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { apiRequest } from '@/lib/api';
import {
  BOOKING_STATUS_META,
  formatFee,
  formatSlotDateDisplay,
  formatTime12h,
  isActiveQueueStatus,
  isCancellableBookingStatus,
  normalizeBookingStatus,
  type DoctorBookingRecord,
  type QueueStatusResponse,
} from '@/lib/doctorTypes';

const CACHE_PREFIX = 'flashmed_doctor_bookings_web_';
const PENDING_PAYU_KEY = 'flashmed_pending_payu_doctor';

function toTimestampMs(t: unknown): number {
  if (!t) return 0;
  if (typeof t === 'object' && t !== null) {
    const obj = t as { toDate?: () => Date; seconds?: number };
    if (typeof obj.toDate === 'function') return obj.toDate().getTime();
    if (typeof obj.seconds === 'number') return obj.seconds * 1000;
  }
  const n = new Date(String(t)).getTime();
  return Number.isFinite(n) ? n : 0;
}

/* ── Live Queue Status Subcard (mirrors OrderTracking.js DoctorQueueDashboard) ── */
function LiveQueueBanner({ bookingId, status }: { bookingId: string; status: string }) {
  const [queue, setQueue] = useState<QueueStatusResponse | null>(null);
  const backoffRef = useRef(30_000);
  const stoppedRef = useRef(false);

  const enabled = isActiveQueueStatus(status) && Boolean(bookingId);

  useEffect(() => {
    if (!enabled) return;
    let mounted = true;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const poll = async () => {
      if (!mounted || stoppedRef.current) return;
      if (typeof document !== 'undefined' && document.hidden) {
        timerId = setTimeout(poll, backoffRef.current);
        return;
      }

      try {
        const res = await fetch(`/api/proxy/doctors/bookings/${encodeURIComponent(bookingId)}/queue-status`, {
          credentials: 'include',
        });
        if (!mounted) return;
        if (!res.ok) {
          if (res.status >= 400 && res.status < 500) {
            stoppedRef.current = true;
            return;
          }
          backoffRef.current = Math.min(backoffRef.current * 2, 300_000);
        } else {
          const data = (await res.json()) as QueueStatusResponse;
          if (data?.success) {
            backoffRef.current = 30_000;
            setQueue(data);
            const norm = normalizeBookingStatus(data.status);
            if (['completed', 'cancelled', 'no_show', 'expired'].includes(norm)) {
              stoppedRef.current = true;
              return;
            }
          }
        }
      } catch {
        backoffRef.current = Math.min(backoffRef.current * 2, 300_000);
      }

      if (mounted && !stoppedRef.current) {
        timerId = setTimeout(poll, backoffRef.current);
      }
    };

    // Initial jitter (0 - 3s) prevents thundering herd across concurrent patients
    const initialDelay = Math.floor(Math.random() * 3000);
    timerId = setTimeout(poll, initialDelay);

    const onVis = () => {
      if (!document.hidden && !stoppedRef.current) {
        if (timerId) clearTimeout(timerId);
        void poll();
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      mounted = false;
      if (timerId) clearTimeout(timerId);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [bookingId, enabled]);

  if (!enabled || !queue) return null;

  return (
    <div style={{
      marginTop: 12,
      padding: '12px 14px',
      borderRadius: 12,
      background: queue.clinicClosedToday
        ? '#fef2f2'
        : queue.sessionActive
          ? 'linear-gradient(135deg, #eff6ff, #ecfdf5)'
          : '#f8fafc',
      border: queue.clinicClosedToday
        ? '1px solid #fecaca'
        : queue.sessionActive
          ? '1px solid #bfdbfe'
          : '1px solid #e2e8f0',
    }}>
      {queue.clinicClosedToday ? (
        <div style={{ fontSize: 13, fontWeight: 700, color: '#b91c1c' }}>
          Clinic marked closed for today. Please check with the clinic before visiting.
        </div>
      ) : (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, color: queue.sessionActive ? '#15803d' : '#64748b' }}>
              {queue.sessionActive ? '🟢 OPD LIVE NOW' : '⏳ QUEUE NOT STARTED YET'}
              {queue.isOnBreak ? ' · Doctor on Short Break' : ''}
            </div>
            <div style={{ fontSize: 15, fontWeight: 900, color: '#0f172a', marginTop: 2 }}>
              In Chamber: #{queue.currentToken ?? 0}
              {queue.serialNumber != null && (
                <span style={{ color: '#1a6bcc', marginLeft: 10 }}>· Your Token: #{queue.serialNumber}</span>
              )}
            </div>
          </div>

          {queue.sessionActive && queue.approxWaitMins != null && (
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700 }}>
                {queue.patientsAhead != null ? `${queue.patientsAhead} ahead` : 'Est. wait'}
              </div>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a' }}>
                {queue.approxWaitMins === 0 ? 'Your turn soon' : `~${queue.approxWaitMins} min`}
              </div>
            </div>
          )}
        </div>
      )}

      {queue.doctorLateNote && (
        <div style={{ marginTop: 8, fontSize: 12.5, color: '#b45309', fontWeight: 600 }}>
          Clinic update: {queue.doctorLateNote}
        </div>
      )}
    </div>
  );
}

export default function DoctorAppointmentsView() {
  const { user } = useAuth();
  const uid = user?.uid || '';
  const [bookings, setBookings] = useState<DoctorBookingRecord[]>([]);
  const [loading, setLoading] = useState(Boolean(uid));
  const [filter, setFilter] = useState<'active' | 'past' | 'all'>('active');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState('');
  const [toast, setToast] = useState('');

  // Rating modal / inline state
  const [ratingBooking, setRatingBooking] = useState<DoctorBookingRecord | null>(null);
  const [ratingStars, setRatingStars] = useState(5);
  const [ratingText, setRatingText] = useState('');
  const [ratingBusy, setRatingBusy] = useState(false);

  const restListRef = useRef<DoctorBookingRecord[] | null>(null);
  const fsListRef = useRef<DoctorBookingRecord[] | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const mergeAndSet = useCallback((targetUid: string) => {
    const rest = restListRef.current;
    const fs = fsListRef.current || [];
    if (rest === null && fs.length === 0) return;

    const base = rest !== null ? rest : fs;
    const fsByPgId = new Map<string, DoctorBookingRecord>();
    for (const d of fs) {
      if (d.postgresBookingId) fsByPgId.set(String(d.postgresBookingId), d);
      if (d.id) fsByPgId.set(String(d.id), d);
    }

    const merged = base.map((b) => {
      const match =
        fsByPgId.get(String(b.postgresBookingId || b.id)) ||
        (b.firestoreId ? fsByPgId.get(String(b.firestoreId)) : undefined);
      if (!match) return b;
      return {
        ...b,
        ...match,
        doctorId: b.doctorId || match.doctorId,
        doctorName: b.doctorName || match.doctorName,
        clinicName: b.clinicName || match.clinicName,
        postgresBookingId: b.postgresBookingId || match.postgresBookingId || b.id,
        status: normalizeBookingStatus(match.status || b.status),
      };
    });

    merged.sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
    setBookings(merged);
    try {
      localStorage.setItem(`${CACHE_PREFIX}${targetUid}`, JSON.stringify(merged.slice(0, 40)));
    } catch {
      // non-fatal
    }
  }, []);

  const fetchRestBookings = useCallback(async () => {
    if (!uid) return;
    try {
      const res = await apiRequest<{ success: boolean; bookings: DoctorBookingRecord[] }>(
        '/api/proxy/doctors/my-bookings',
      );
      const list = Array.isArray(res?.bookings) ? res.bookings : [];
      restListRef.current = list.map((b) => ({
        ...b,
        postgresBookingId: b.id,
        status: normalizeBookingStatus(b.status),
      }));
      mergeAndSet(uid);
    } catch {
      // Keep cached/Firestore list if REST temporarily unreachable
    } finally {
      setLoading(false);
    }
  }, [mergeAndSet, uid]);

  useEffect(() => {
    if (!uid) {
      queueMicrotask(() => setLoading(false));
      return;
    }

    // 1. Instant cache paint (via microtask callback to keep effect pure)
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem(`${CACHE_PREFIX}${uid}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setBookings(parsed);
        }
      } catch {
        // non-fatal
      }
    });

    // 2. Authoritative REST fetch
    void fetchRestBookings();

    // 3. Auto-check any pending PayU payment stored in localStorage
    try {
      const pendingRaw = localStorage.getItem(PENDING_PAYU_KEY);
      if (pendingRaw) {
        const pending = JSON.parse(pendingRaw);
        if (pending?.txnid) {
          fetch(`/api/proxy/payments/payu/status/${encodeURIComponent(pending.txnid)}`, { credentials: 'include' })
            .then((r) => (r.ok ? r.json() : null))
            .then(async (s) => {
              if (s?.status === 'PAID') {
                await apiRequest('/api/proxy/payments/payu/confirm-paid', {
                  method: 'POST',
                  body: JSON.stringify({
                    txnid: pending.txnid,
                    cfOrderId: pending.txnid,
                    orderType: 'doctor_booking',
                    internalOrderId: pending.bookingId,
                    doctorBookingMeta: pending.doctorBookingMeta,
                  }),
                }).catch(() => null);
                localStorage.removeItem(PENDING_PAYU_KEY);
                void fetchRestBookings();
              }
            })
            .catch(() => {});
        }
      }
    } catch {
      // non-fatal
    }

    // 4. Real-time Firestore listener overlay
    if (!db) return;
    let unsub: (() => void) | null = null;
    try {
      const q = query(collection(db, 'doctorBookings'), where('customerId', '==', uid));
      unsub = onSnapshot(
        q,
        (snap) => {
          fsListRef.current = snap.docs.map((d) => ({
            ...(d.data() as DoctorBookingRecord),
            id: d.id,
            firestoreId: d.id,
            status: normalizeBookingStatus((d.data() as DoctorBookingRecord).status),
          }));
          mergeAndSet(uid);
          setLoading(false);
        },
        () => {},
      );
    } catch {
      // non-fatal
    }

    return () => {
      try {
        unsub?.();
      } catch {
        // ignore
      }
    };
  }, [fetchRestBookings, mergeAndSet, uid]);

  const handleCancelBooking = async (b: DoctorBookingRecord) => {
    const pgId = b.postgresBookingId || b.id;
    if (!pgId || !confirm(`Cancel your appointment with ${b.doctorName || 'Doctor'}?`)) return;

    setBusyId(pgId);
    setErrorBanner('');
    try {
      await apiRequest(`/api/proxy/doctors/bookings/${encodeURIComponent(pgId)}/cancel`, {
        method: 'DELETE',
      });
      showToast('Appointment cancelled');
      await fetchRestBookings();
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to cancel booking.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePayNow = async (b: DoctorBookingRecord) => {
    if (!user?.uid) return;
    const pgId = b.postgresBookingId || b.id;
    const amount = b.bookingMode === 'partial' ? 99 : Math.max(99, Number(b.consultationFee) || 99);
    let popup: Window | null = null;
    try {
      popup = window.open('about:blank', 'flashmed_payu_checkout');
    } catch {
      popup = null;
    }

    setBusyId(pgId);
    setErrorBanner('');
    try {
      const doctorBookingMeta = {
        bookingId: pgId,
        postgresBookingId: pgId,
        doctorId: b.doctorId,
        doctorName: b.doctorName || 'Doctor',
        specialty: b.specialty || 'Consultation',
        clinicName: b.clinicName || 'Clinic',
        slotDate: b.slotDate || '',
        slotTime: b.slotTime || '00:00',
        bookingMode: b.bookingMode || 'partial',
        consultationFee: Number(b.consultationFee || amount),
      };

      const cleanPhone = String(b.patientPhone || user.phone || '').replace(/\D/g, '').slice(-10) || '9999999999';
      const orderRes = await apiRequest<{ txnid: string; checkoutUrl: string; amount: number }>(
        '/api/proxy/payments/payu/create-order',
        {
          method: 'POST',
          body: JSON.stringify({
            orderId: pgId,
            internalOrderId: pgId,
            amount,
            customerId: user.uid,
            customerPhone: cleanPhone,
            customerName: b.patientName || user.name || 'Patient',
            orderType: 'doctor_booking',
            description: `OPD Appointment — ${b.doctorName || 'Doctor'}`,
            doctorBookingMeta,
          }),
        },
      );

      localStorage.setItem(
        PENDING_PAYU_KEY,
        JSON.stringify({
          txnid: orderRes.txnid,
          checkoutUrl: orderRes.checkoutUrl,
          amount: orderRes.amount,
          bookingId: pgId,
          doctorBookingMeta,
        }),
      );

      if (popup && !popup.closed && orderRes.checkoutUrl) {
        popup.location.href = orderRes.checkoutUrl;
        showToast('Finish payment in the PayU tab, then refresh to confirm.');
      } else if (orderRes.checkoutUrl) {
        window.open(orderRes.checkoutUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: unknown) {
      if (popup && !popup.closed) popup.close();
      setErrorBanner(err instanceof Error ? err.message : 'Unable to start PayU payment.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingBooking) return;
    const pgId = ratingBooking.postgresBookingId || ratingBooking.id;
    setRatingBusy(true);
    setErrorBanner('');
    try {
      await apiRequest('/api/proxy/doctors/rate', {
        method: 'POST',
        body: JSON.stringify({
          bookingId: pgId,
          doctorId: ratingBooking.doctorId,
          rating: ratingStars,
          review: ratingText.trim(),
        }),
      });
      setRatingBooking(null);
      setRatingText('');
      showToast('Thank you for rating your consultation!');
      await fetchRestBookings();
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not submit rating.');
    } finally {
      setRatingBusy(false);
    }
  };

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const s = normalizeBookingStatus(b.status);
      const isPast = ['completed', 'cancelled', 'no_show', 'expired'].includes(s);
      if (filter === 'active') return !isPast;
      if (filter === 'past') return isPast;
      return true;
    });
  }, [bookings, filter]);

  return (
    <div className="page-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 6 }}>
        <h1 className="page-title">My Appointments</h1>
        <Link href="/doctor" className="btn btn-primary btn-sm">
          + Book New Doctor
        </Link>
      </div>
      <p className="page-subtitle">Live OPD queue tracking, token numbers, and booking history</p>

      {toast && (
        <div style={{
          padding: '10px 14px',
          borderRadius: 10,
          background: '#ecfdf5',
          border: '1px solid #a7f3d0',
          color: '#065f46',
          fontWeight: 700,
          fontSize: 13.5,
          marginBottom: 14,
        }}>
          ✓ {toast}
        </div>
      )}

      {errorBanner && (
        <div style={{
          padding: '10px 14px',
          borderRadius: 10,
          background: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#b91c1c',
          fontWeight: 600,
          fontSize: 13.5,
          marginBottom: 14,
        }}>
          {errorBanner}
        </div>
      )}

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {(['active', 'past', 'all'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`btn btn-sm ${filter === tab ? 'btn-primary' : 'btn-ghost'}`}
          >
            {tab === 'active' ? 'Upcoming & Active' : tab === 'past' ? 'Past & Completed' : 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: 120, borderRadius: 16 }} />
          ))}
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="glass-card" style={{ padding: '54px 24px', textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🩺</div>
          <h3 className="h4" style={{ marginBottom: 8 }}>No {filter !== 'all' ? filter : ''} appointments yet</h3>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: 20 }}>
            Find verified specialists near you and book an instant OPD token.
          </p>
          <Link href="/doctor" className="btn btn-primary">
            Find Doctors Now →
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filteredBookings.map((b) => {
            const normStatus = normalizeBookingStatus(b.status);
            const meta = BOOKING_STATUS_META[normStatus] || BOOKING_STATUS_META.pending;
            const pgId = b.postgresBookingId || b.id;

            return (
              <div
                key={b.id}
                className="glass-card"
                style={{ padding: 18, borderRadius: 16 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                      <span style={{
                        padding: '3px 10px',
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 800,
                        background: meta.bg,
                        color: meta.color,
                        border: `1px solid ${meta.border}`,
                      }}>
                        {meta.label}
                      </span>
                      {b.serialNumber != null && (
                        <span style={{ fontSize: 13, fontWeight: 900, color: '#1a6bcc' }}>
                          Token #{b.serialNumber}
                        </span>
                      )}
                    </div>

                    <h3 style={{ fontSize: 17, fontWeight: 800, color: 'var(--color-text)' }}>
                      {b.doctorName || 'Doctor Consultation'}
                    </h3>
                    <div style={{ fontSize: 13, color: 'var(--color-text-muted)', marginTop: 2 }}>
                      {b.specialty ? `${b.specialty} · ` : ''}
                      {b.clinicName || 'Clinic'}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--color-text)' }}>
                      {formatSlotDateDisplay(b.slotDate)}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--color-text-muted)' }}>
                      {formatTime12h(b.slotTime)}
                    </div>
                    {Number(b.consultationFee) > 0 && (
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#15803d', marginTop: 2 }}>
                        Fee: {formatFee(b.consultationFee)}
                      </div>
                    )}
                  </div>
                </div>

                {b.patientName && (
                  <div style={{ fontSize: 12.5, color: 'var(--color-text-muted)', marginTop: 8 }}>
                    Patient: <strong>{b.patientName}</strong>
                    {b.consultationMode ? ` · ${b.consultationMode === 'online' ? 'Video Consult' : 'Clinic Visit'}` : ''}
                  </div>
                )}

                <LiveQueueBanner bookingId={pgId} status={normStatus} />

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
                  {normStatus === 'awaiting_payment' && (
                    <button
                      type="button"
                      disabled={busyId === pgId}
                      onClick={() => void handlePayNow(b)}
                      className="btn btn-primary btn-sm"
                    >
                      {busyId === pgId ? 'Opening PayU...' : 'Complete Payment Now →'}
                    </button>
                  )}

                  {b.doctorId && (
                    <Link href={`/doctors/${encodeURIComponent(b.doctorId)}`} className="btn btn-ghost btn-sm">
                      View Doctor
                    </Link>
                  )}

                  {isCancellableBookingStatus(normStatus) && (
                    <button
                      type="button"
                      disabled={busyId === pgId}
                      onClick={() => void handleCancelBooking(b)}
                      className="btn btn-sm"
                      style={{
                        background: 'rgba(220, 38, 38, 0.08)',
                        color: '#dc2626',
                        border: '1px solid rgba(220, 38, 38, 0.2)',
                      }}
                    >
                      {busyId === pgId ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}

                  {['completed', 'confirmed'].includes(normStatus) && !b.customerRated && (
                    <button
                      type="button"
                      onClick={() => {
                        setRatingBooking(b);
                        setRatingStars(5);
                        setRatingText('');
                      }}
                      className="btn btn-sm"
                      style={{
                        background: '#fef3c7',
                        color: '#b45309',
                        border: '1px solid #fde68a',
                      }}
                    >
                      ★ Rate Visit
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Rate Doctor Modal */}
      {ratingBooking && (
        <div className="modal-backdrop" onClick={() => setRatingBooking(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Rate {ratingBooking.doctorName}</div>
              <button type="button" className="modal-close" onClick={() => setRatingBooking(null)}>✕</button>
            </div>
            <form onSubmit={(e) => void handleSubmitRating(e)} className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingStars(star)}
                    style={{
                      fontSize: 34,
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: star <= ratingStars ? '#f59e0b' : '#cbd5e1',
                    }}
                  >
                    ★
                  </button>
                ))}
              </div>
              <textarea
                placeholder="Share your clinic or consultation experience (optional)"
                value={ratingText}
                onChange={(e) => setRatingText(e.target.value)}
                rows={3}
                maxLength={500}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1px solid #cbd5e1',
                  fontSize: 14,
                }}
              />
              <button type="submit" disabled={ratingBusy} className="btn btn-primary w-full">
                {ratingBusy ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
