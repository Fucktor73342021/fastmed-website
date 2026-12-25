'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useAuth, type UserData } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';
import {
  CLINIC_PARTNER_CONSENT_TYPE,
  CLINIC_PARTNER_CONSENT_VERSION,
  formatFee,
  formatSlotDateDisplay,
  formatTime12h,
  getModeFeeInfo,
  getTodayIST,
  type CalendarDateEntry,
  type DoctorClinicOption,
  type DoctorPublicProfile,
  type DoctorSessionState,
  type SlotEntry,
} from '@/lib/doctorTypes';
import UnifiedOtpAuth from '@/components/auth/UnifiedOtpAuth';
import PartnerConsentBox from './PartnerConsentBox';

interface DoctorBookingWidgetProps {
  doctor: DoctorPublicProfile;
  initialClinics?: DoctorClinicOption[];
  initialCalendarDates?: CalendarDateEntry[];
  initialSlots?: SlotEntry[];
  autoBook?: boolean;
  onClinicChange?: (doctorId: string) => void;
  onBooked?: (bookingId: string) => void;
}

interface BookingResultState {
  bookingId: string;
  bookingMode: string;
  requiresPayment: boolean;
  amountDue: number;
  amountDueAtClinic: number;
  consultationFee: number;
  serialNumber: number | null;
  provisionalSerial: number | null;
  slotDate: string;
  slotTime: string;
  patientName: string;
  serialDisclaimer: string;
  clinicName: string;
  doctorName: string;
}

interface PendingPayuState {
  txnid: string;
  checkoutUrl: string;
  amount: number;
  bookingId: string;
  doctorBookingMeta: Record<string, unknown>;
}

const PENDING_PAYU_STORAGE_KEY = 'flashmed_pending_payu_doctor';

export default function DoctorBookingWidget({
  doctor: initialDoctor,
  initialClinics = [],
  initialCalendarDates = [],
  initialSlots = [],
  autoBook = false,
  onClinicChange,
  onBooked,
}: DoctorBookingWidgetProps) {
  const { user } = useAuth();

  const firstSsrDate =
    initialCalendarDates.find((dt) => dt.status === 'available')?.date ||
    initialCalendarDates[0]?.date ||
    '';

  // Active doctor profile (can switch when doctor has multiple clinic locations)
  const [doctor, setDoctor] = useState<DoctorPublicProfile>(initialDoctor);
  const [clinics, setClinics] = useState<DoctorClinicOption[]>(initialClinics);
  const [sessionState, setSessionState] = useState<DoctorSessionState | null>(null);

  // Scheduling state (pre-hydrated from SSR when available for zero-skeleton AI/search visibility)
  const [calendarDates, setCalendarDates] = useState<CalendarDateEntry[]>(initialCalendarDates);
  const [calendarLoadedFor, setCalendarLoadedFor] = useState<string>(
    initialCalendarDates.length > 0 ? initialDoctor.id : '',
  );
  const [selectedDate, setSelectedDate] = useState<string>(firstSsrDate);
  const [slots, setSlots] = useState<SlotEntry[]>(initialSlots);
  const [slotsLoadedKey, setSlotsLoadedKey] = useState<string>(
    initialSlots.length > 0 && firstSsrDate ? `${initialDoctor.id}:${firstSsrDate}` : '',
  );
  const [selectedSlot, setSelectedSlot] = useState<SlotEntry | null>(
    () => initialSlots.find((s) => s.available) || null,
  );

  const calendarLoading = calendarLoadedFor !== doctor.id;
  const activeSlotKey = selectedDate ? `${doctor.id}:${selectedDate}` : '';
  const slotsLoading = Boolean(activeSlotKey) && slotsLoadedKey !== activeSlotKey;

  // Patient & consultation configuration
  const allowModeSwitch = String(doctor.consultationMode || 'offline').toLowerCase() === 'both';
  const defaultConsultMode: 'online' | 'offline' =
    String(doctor.consultationMode || '').toLowerCase() === 'online'
      ? 'online'
      : doctor.preferredMode === 'online' && allowModeSwitch
        ? 'online'
        : 'offline';
  const [consultationMode, setConsultationMode] = useState<'online' | 'offline'>(defaultConsultMode);

  const [bookingFor, setBookingFor] = useState<'self' | 'family'>('self');
  const [patientNameOverride, setPatientNameOverride] = useState<string | null>(null);
  const [patientPhoneOverride, setPatientPhoneOverride] = useState<string | null>(null);
  const [patientAgeOverride, setPatientAgeOverride] = useState<string | null>(null);
  const [patientSex, setPatientSex] = useState<'Male' | 'Female' | 'Other' | ''>('');
  const [symptoms, setSymptoms] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);

  const patientName = patientNameOverride ?? (bookingFor === 'self' ? user?.name || '' : '');
  const patientPhone =
    patientPhoneOverride ??
    (bookingFor === 'self' ? String(user?.phone || '').replace(/\D/g, '').slice(-10) : '');
  const patientAge =
    patientAgeOverride ??
    (bookingFor === 'self' && user?.age != null ? String(user.age) : '');

  // Auth modal & payment / confirmation states
  const [showGuestAuth, setShowGuestAuth] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [bookingResult, setBookingResult] = useState<BookingResultState | null>(null);

  // PayU states
  const [payuPending, setPayuPending] = useState<PendingPayuState | null>(null);
  const [payuStatusText, setPayuStatusText] = useState('');
  const [payuChecking, setPayuChecking] = useState(false);
  const [payuConfirmedSerial, setPayuConfirmedSerial] = useState<number | null>(null);
  const popupRef = useRef<Window | null>(null);
  const submitLockRef = useRef(false);

  // Fetch clinics list & live clinic session state
  useEffect(() => {
    const controller = new AbortController();
    const docId = doctor.id;

    if (initialClinics.length === 0) {
      fetch(`/api/proxy/doctors/clinics/${encodeURIComponent(docId)}`, { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (Array.isArray(d?.clinics) && d.clinics.length > 0) {
            setClinics(d.clinics);
          }
        })
        .catch(() => {});
    }

    fetch(`/api/proxy/doctors/session/${encodeURIComponent(docId)}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.session) setSessionState(d.session);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [doctor.id, initialClinics.length]);

  // Load 45-day calendar for active doctor
  useEffect(() => {
    const controller = new AbortController();
    const targetDocId = doctor.id;
    const today = getTodayIST();

    fetch(`/api/proxy/doctors/calendar/${encodeURIComponent(targetDocId)}?from=${today}&days=45`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((d) => {
        const list: CalendarDateEntry[] = Array.isArray(d?.dates) ? d.dates : [];
        setCalendarDates(list);
        const firstOpen = list.find((dt) => dt.status === 'available');
        setSelectedDate((prev) =>
          prev && list.some((dt) => dt.date === prev) ? prev : firstOpen?.date || list[0]?.date || '',
        );
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setErrorMsg('Unable to load availability calendar right now.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCalendarLoadedFor(targetDocId);
        }
      });

    return () => controller.abort();
  }, [doctor.id]);

  // Load slots for selectedDate
  useEffect(() => {
    if (!selectedDate) return;
    const controller = new AbortController();
    const slotKey = `${doctor.id}:${selectedDate}`;

    fetch(
      `/api/proxy/slots/${encodeURIComponent(doctor.id)}/available?date=${encodeURIComponent(selectedDate)}`,
      { signal: controller.signal },
    )
      .then((r) => r.json())
      .then((d) => {
        const list: SlotEntry[] = Array.isArray(d?.slots) ? d.slots : [];
        setSlots(list);
        setSelectedSlot((prev) => {
          if (prev && list.some((s) => s.time === prev.time && s.available)) {
            return prev;
          }
          return list.find((s) => s.available) || null;
        });
      })
      .catch(() => {
        setSlots([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setSlotsLoadedKey(slotKey);
        }
      });

    return () => controller.abort();
  }, [doctor.id, selectedDate]);

  // Switch clinic instance
  const handleSelectClinic = async (opt: DoctorClinicOption) => {
    if (opt.doctorId === doctor.id) return;
    setErrorMsg('');
    setBookingResult(null);
    setPayuPending(null);
    setCalendarDates([]);
    setSelectedDate('');
    setSlots([]);
    setSelectedSlot(null);
    try {
      const res = await fetch(`/api/proxy/public-profile?type=doctor&id=${encodeURIComponent(opt.doctorId)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.doctor) {
          setDoctor(data.doctor);
          onClinicChange?.(opt.doctorId);
          return;
        }
      }
    } catch {
      // Fallback to updating local clinic fields if profile fetch fails
    }
    setDoctor((prev) => ({
      ...prev,
      id: opt.doctorId,
      clinicName: opt.clinicName || prev.clinicName,
      facilityAddress: opt.clinicAddress || prev.facilityAddress,
      facilityUid: opt.facilityUid || prev.facilityUid,
      bookingMode: opt.bookingMode || prev.bookingMode,
      consultationFee: opt.consultationFee ?? prev.consultationFee,
      amountDue: opt.amountDue ?? prev.amountDue,
      available: opt.available ?? prev.available,
    }));
    onClinicChange?.(opt.doctorId);
  };

  const feeInfo = useMemo(() => getModeFeeInfo(doctor, consultationMode), [doctor, consultationMode]);

  const confirmAndRecordConsent = useCallback(async () => {
    await apiRequest('/api/proxy/consent', {
      method: 'POST',
      body: JSON.stringify({
        consentType: CLINIC_PARTNER_CONSENT_TYPE,
        accepted: true,
        version: CLINIC_PARTNER_CONSENT_VERSION,
      }),
    }).catch(() => null);
  }, []);

  // Poll PayU status until PAID or timeout
  const confirmPayuPayment = useCallback(
    async (pending: PendingPayuState, isManual = false): Promise<boolean> => {
      setPayuChecking(true);
      try {
        // Trigger server-to-server PayU verify first when manual or polling
        const verifyRes = await apiRequest<{
          success: boolean;
          status: string;
          txnid?: string;
          message?: string;
        }>(`/api/proxy/payments/payu/verify/${encodeURIComponent(pending.txnid)}`).catch(() => null);

        const statusRes =
          verifyRes?.status === 'PAID'
            ? verifyRes
            : await apiRequest<{
                success: boolean;
                status: string;
                txnid?: string;
                message?: string;
              }>(`/api/proxy/payments/payu/status/${encodeURIComponent(pending.txnid)}`).catch(() => null);

        const currentStatus = String(statusRes?.status || 'PENDING').toUpperCase();

        if (currentStatus === 'PAID') {
          const confirmRes = await apiRequest<{
            success: boolean;
            status: string;
            serialNumber?: number;
            message?: string;
          }>('/api/proxy/payments/payu/confirm-paid', {
            method: 'POST',
            body: JSON.stringify({
              txnid: pending.txnid,
              cfOrderId: pending.txnid,
              orderType: 'doctor_booking',
              internalOrderId: pending.bookingId,
              doctorBookingMeta: pending.doctorBookingMeta,
            }),
          });

          if (confirmRes.success || confirmRes.status === 'PAID') {
            try {
              localStorage.removeItem(PENDING_PAYU_STORAGE_KEY);
              popupRef.current?.close();
            } catch {
              // ignore popup close errors
            }
            setPayuConfirmedSerial(confirmRes.serialNumber ?? null);
            setPayuStatusText('Payment confirmed!');
            return true;
          }
        } else if (currentStatus === 'FAILED') {
          setPayuStatusText(statusRes?.message || 'Payment was declined or cancelled. You can retry below.');
          return false;
        } else if (isManual) {
          setPayuStatusText('Payment is still showing as pending with PayU. Finish paying in the PayU tab and click Verify again.');
        }
        return false;
      } catch (err: unknown) {
        if (isManual) {
          setPayuStatusText(err instanceof Error ? err.message : 'Unable to verify payment yet.');
        }
        return false;
      } finally {
        setPayuChecking(false);
      }
    },
    [],
  );

  // Automatic polling while PayU window is active
  useEffect(() => {
    if (!payuPending || payuConfirmedSerial !== null) return;
    let active = true;
    const poll = async () => {
      if (!active) return;
      const done = await confirmPayuPayment(payuPending, false);
      if (done) active = false;
    };
    const interval = setInterval(poll, 3000);
    const onFocus = () => void poll();
    window.addEventListener('focus', onFocus);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [payuPending, payuConfirmedSerial, confirmPayuPayment]);

  const startPayuCheckout = useCallback(async (result: BookingResultState) => {
    if (!user?.uid) return;
    setErrorMsg('');
    setPayuStatusText('Preparing secure PayU checkout...');

    // Pre-open blank window synchronously inside click handler so Safari/mobile doesn't block popup
    let popup: Window | null = null;
    try {
      popup = window.open('about:blank', 'flashmed_payu_checkout');
      popupRef.current = popup;
    } catch {
      popup = null;
    }

    try {
      const cleanPhone = (patientPhone || user.phone || '').replace(/\D/g, '').slice(-10) || '9999999999';
      const doctorBookingMeta = {
        bookingId: result.bookingId,
        postgresBookingId: result.bookingId,
        doctorId: doctor.id,
        doctorName: result.doctorName,
        specialty: doctor.specialty || 'Doctor Consultation',
        clinicName: result.clinicName,
        slotDate: result.slotDate,
        slotTime: result.slotTime,
        bookingMode: result.bookingMode,
        consultationFee: result.consultationFee,
      };

      const orderRes = await apiRequest<{
        success: boolean;
        txnid: string;
        checkoutUrl: string;
        paymentLink?: string;
        amount: number;
      }>('/api/proxy/payments/payu/create-order', {
        method: 'POST',
        body: JSON.stringify({
          orderId: result.bookingId,
          internalOrderId: result.bookingId,
          amount: result.amountDue,
          customerId: user.uid,
          customerPhone: cleanPhone,
          customerName: result.patientName || user.name || 'Patient',
          orderType: 'doctor_booking',
          description: `OPD Appointment — ${result.doctorName}`,
          doctorBookingMeta,
        }),
      });

      const checkoutUrl = orderRes.checkoutUrl || orderRes.paymentLink || '';
      const nextPending: PendingPayuState = {
        txnid: orderRes.txnid,
        checkoutUrl,
        amount: orderRes.amount || result.amountDue,
        bookingId: result.bookingId,
        doctorBookingMeta,
      };

      try {
        localStorage.setItem(PENDING_PAYU_STORAGE_KEY, JSON.stringify(nextPending));
      } catch {
        // non-fatal
      }
      setPayuPending(nextPending);
      setPayuStatusText('Complete payment in the PayU tab — this page updates automatically once paid.');

      if (popup && !popup.closed && checkoutUrl) {
        popup.location.href = checkoutUrl;
      } else if (popup) {
        popup.close();
      }
    } catch (err: unknown) {
      if (popup && !popup.closed) popup.close();
      setPayuStatusText('');
      setErrorMsg(err instanceof Error ? err.message : 'Unable to initialize online payment. Please try again.');
    }
  }, [doctor.id, doctor.specialty, patientPhone, user]);

  const executeBooking = useCallback(async (overrideUser?: UserData) => {
    if (submitLockRef.current) return;
    if (!selectedDate) {
      setErrorMsg('Please select an appointment date.');
      return;
    }

    const activeUser = overrideUser || user;
    const effectiveName = (patientName || activeUser?.name || '').trim();
    const effectivePhone = (patientPhone || activeUser?.phone || '').replace(/\D/g, '').slice(-10);

    if (effectiveName.length < 2) {
      setErrorMsg('Please enter the patient’s full name.');
      return;
    }
    if (!consentChecked) {
      setErrorMsg('Please review and accept the clinic booking notice before confirming.');
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setErrorMsg('');

    try {
      await confirmAndRecordConsent();

      const chosenTime = selectedSlot?.time || '00:00';
      const data = await apiRequest<{
        success: boolean;
        bookingId: string;
        bookingMode: string;
        amountDue: number;
        amountUpfront: number;
        amountDueAtClinic: number;
        consultationFee: number;
        requiresPayment: boolean;
        initialStatus: string;
        serialNumber: number | null;
        provisionalSerial: number | null;
        patientName: string;
        serialDisclaimer: string;
      }>('/api/proxy/doctors/book', {
        method: 'POST',
        body: JSON.stringify({
          doctorId: doctor.id,
          slotDate: selectedDate,
          slotTime: chosenTime,
          patientName: effectiveName,
          patientPhone: effectivePhone,
          patientAge: patientAge ? Number(patientAge) : null,
          patientSex: patientSex || null,
          symptoms: symptoms.trim(),
          note: symptoms.trim(),
          consultationMode,
        }),
      });

      const resultObj: BookingResultState = {
        bookingId: data.bookingId,
        bookingMode: data.bookingMode || feeInfo.mode,
        requiresPayment: Boolean(data.requiresPayment || data.amountDue > 0),
        amountDue: Number(data.amountDue || 0),
        amountDueAtClinic: Number(data.amountDueAtClinic || 0),
        consultationFee: Number(data.consultationFee || feeInfo.resolvedFee || 0),
        serialNumber: data.serialNumber ?? null,
        provisionalSerial: data.provisionalSerial ?? null,
        slotDate: selectedDate,
        slotTime: chosenTime,
        patientName: data.patientName || effectiveName,
        serialDisclaimer: data.serialDisclaimer || '',
        clinicName: doctor.clinicName || doctor.facilityName || 'Clinic',
        doctorName: doctor.name,
      };

      setBookingResult(resultObj);
      onBooked?.(data.bookingId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to book appointment right now.';
      setErrorMsg(msg);
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }, [
    confirmAndRecordConsent,
    consentChecked,
    consultationMode,
    doctor.clinicName,
    doctor.facilityName,
    doctor.id,
    doctor.name,
    feeInfo.mode,
    feeInfo.resolvedFee,
    onBooked,
    patientAge,
    patientName,
    patientPhone,
    patientSex,
    selectedDate,
    selectedSlot,
    symptoms,
    user,
  ]);

  const handlePrimaryBookClick = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedDate) {
      setErrorMsg('Please select an available date.');
      return;
    }
    if (!consentChecked) {
      setErrorMsg('Please check the authorization box before proceeding.');
      return;
    }

    if (!user?.uid) {
      setShowGuestAuth(true);
      return;
    }

    void executeBooking();
  };

  const clinicMapUrl = useMemo(() => {
    if (doctor.facilityCoordinates?.lat && doctor.facilityCoordinates?.lng) {
      return `https://www.google.com/maps/search/?api=1&query=${doctor.facilityCoordinates.lat},${doctor.facilityCoordinates.lng}`;
    }
    const q = encodeURIComponent(
      [doctor.clinicName || doctor.facilityName, doctor.facilityAddress || doctor.location?.address]
        .filter(Boolean)
        .join(', '),
    );
    return q ? `https://www.google.com/maps/search/?api=1&query=${q}` : null;
  }, [doctor]);

  /* ──────────────────────────────────────────────────────────────
     BOOKING CONFIRMED / PAYMENT RECEIPT SCREEN
     ────────────────────────────────────────────────────────────── */
  if (bookingResult) {
    const isPaidFinal = !bookingResult.requiresPayment || payuConfirmedSerial !== null;
    const finalSerial = payuConfirmedSerial ?? bookingResult.serialNumber;

    return (
      <div style={{
        background: '#fff',
        borderRadius: 18,
        border: '1px solid #e2e8f0',
        padding: 22,
        boxShadow: '0 8px 28px rgba(15,23,42,0.06)',
      }}>
        {isPaidFinal ? (
          <div>
            <div style={{
              width: 54,
              height: 54,
              borderRadius: 999,
              background: '#dcfce7',
              color: '#16a34a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 26,
              fontWeight: 900,
              marginBottom: 14,
            }}>
              ✓
            </div>

            <h3 style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', marginBottom: 4 }}>
              Appointment Confirmed!
            </h3>
            <p style={{ fontSize: 13.5, color: '#64748b', marginBottom: 18 }}>
              {bookingResult.doctorName} · {bookingResult.clinicName}
            </p>

            <div style={{
              background: 'linear-gradient(135deg, #eff6ff, #f0fdf4)',
              border: '1.5px solid #bfdbfe',
              borderRadius: 14,
              padding: 16,
              marginBottom: 16,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#1a6bcc', textTransform: 'uppercase' }}>
                  Confirmed OPD Queue Token
                </div>
                <div style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}>
                  {finalSerial ? `#${finalSerial}` : 'Confirmed'}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>
                  {formatSlotDateDisplay(bookingResult.slotDate)}
                </div>
                <div style={{ fontSize: 12.5, color: '#475569', fontWeight: 600 }}>
                  {formatTime12h(bookingResult.slotTime)}
                </div>
              </div>
            </div>

            <div style={{ fontSize: 13, color: '#475569', display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 18 }}>
              <div><strong>Patient:</strong> {bookingResult.patientName}</div>
              <div>
                <strong>Mode:</strong> {consultationMode === 'online' ? 'Video Consultation' : 'In-Clinic Visit'}
              </div>
              {bookingResult.amountDueAtClinic > 0 && (
                <div>
                  <strong>Payable at Clinic:</strong> {formatFee(bookingResult.amountDueAtClinic)}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Link
                href="/appointments"
                style={{
                  display: 'block',
                  textAlign: 'center',
                  padding: '13px 16px',
                  borderRadius: 12,
                  background: '#1a6bcc',
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: 14.5,
                  textDecoration: 'none',
                }}
              >
                Track Live OPD Queue →
              </Link>

              {clinicMapUrl && (
                <a
                  href={clinicMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'block',
                    textAlign: 'center',
                    padding: '11px 16px',
                    borderRadius: 12,
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    color: '#0f172a',
                    fontWeight: 700,
                    fontSize: 13.5,
                    textDecoration: 'none',
                  }}
                >
                  Open Clinic Directions in Maps ↗
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setBookingResult(null);
                  setPayuPending(null);
                  setPayuConfirmedSerial(null);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#64748b',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  padding: '6px 0',
                }}
              >
                Book another family member
              </button>
            </div>
          </div>
        ) : (
          /* PAID BOOKING — PAYMENT PENDING SCREEN */
          <div>
            <div style={{
              display: 'inline-block',
              padding: '4px 10px',
              borderRadius: 999,
              background: '#fef3c7',
              color: '#b45309',
              fontSize: 11.5,
              fontWeight: 800,
              marginBottom: 10,
            }}>
              SLOT HELD · PAYMENT REQUIRED
            </div>

            <h3 style={{ fontSize: 19, fontWeight: 900, color: '#0f172a', marginBottom: 6 }}>
              Complete {formatFee(bookingResult.amountDue)} to Confirm Token
            </h3>
            <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.5, marginBottom: 16 }}>
              {bookingResult.serialDisclaimer}
            </p>

            {errorMsg && (
              <div style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                fontSize: 13,
                marginBottom: 12,
              }}>
                {errorMsg}
              </div>
            )}

            {payuStatusText && (
              <div style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                color: '#1e40af',
                fontSize: 13,
                fontWeight: 600,
                marginBottom: 14,
              }}>
                {payuStatusText}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {!payuPending ? (
                <button
                  type="button"
                  onClick={() => void startPayuCheckout(bookingResult)}
                  style={{
                    width: '100%',
                    padding: '14px 18px',
                    borderRadius: 12,
                    border: 'none',
                    background: 'linear-gradient(135deg, #1a6bcc, #0077b6)',
                    color: '#fff',
                    fontSize: 15,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Pay {formatFee(bookingResult.amountDue)} Securely via PayU →
                </button>
              ) : (
                <>
                  {payuPending.checkoutUrl && (
                    <a
                      href={payuPending.checkoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'block',
                        textAlign: 'center',
                        padding: '13px 16px',
                        borderRadius: 12,
                        background: 'linear-gradient(135deg, #1a6bcc, #0077b6)',
                        color: '#fff',
                        fontSize: 14.5,
                        fontWeight: 800,
                        textDecoration: 'none',
                      }}
                    >
                      Open PayU Checkout Window ↗
                    </a>
                  )}

                  <button
                    type="button"
                    disabled={payuChecking}
                    onClick={() => void confirmPayuPayment(payuPending, true)}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      borderRadius: 12,
                      border: '1.5px solid #16a34a',
                      background: '#f0fdf4',
                      color: '#15803d',
                      fontSize: 14,
                      fontWeight: 800,
                      cursor: payuChecking ? 'wait' : 'pointer',
                    }}
                  >
                    {payuChecking ? 'Verifying with PayU...' : 'I Completed Payment — Verify Now ✓'}
                  </button>
                </>
              )}

              <Link
                href="/appointments"
                style={{
                  textAlign: 'center',
                  fontSize: 13,
                  color: '#64748b',
                  fontWeight: 700,
                  textDecoration: 'none',
                  paddingTop: 6,
                }}
              >
                Pay later or manage in My Appointments →
              </Link>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ──────────────────────────────────────────────────────────────
     INLINE GUEST OTP LOGIN / REGISTER STEP (QR / SHARED LINK)
     ────────────────────────────────────────────────────────────── */
  if (showGuestAuth) {
    return (
      <div style={{
        background: '#fff',
        borderRadius: 18,
        border: '1.5px solid #bfdbfe',
        padding: 22,
        boxShadow: '0 10px 30px rgba(26,107,204,0.1)',
      }}>
        <div style={{
          padding: '8px 12px',
          borderRadius: 10,
          background: '#eff6ff',
          fontSize: 12.5,
          color: '#1d4ed8',
          fontWeight: 700,
          marginBottom: 14,
        }}>
          Hold preserved: {formatSlotDateDisplay(selectedDate)}
          {selectedSlot ? ` · Queue Slot #${selectedSlot.slotNumber}` : ''} — verify mobile once to confirm booking.
        </div>

        <UnifiedOtpAuth
          compact
          title="Quick Verify to Book"
          subtitle="Enter your mobile number. New users register in 1 step."
          onSuccess={(authedUser) => {
            setShowGuestAuth(false);
            void executeBooking(authedUser);
          }}
          onCancel={() => {
            setShowGuestAuth(false);
          }}
        />
      </div>
    );
  }

  /* ──────────────────────────────────────────────────────────────
     MAIN BOOKING WORKSPACE
     ────────────────────────────────────────────────────────────── */
  const visibleCalendarDates = calendarDates.slice(0, 14);
  const availableSlotsCount = slots.filter((s) => s.available).length;

  return (
    <form
      onSubmit={handlePrimaryBookClick}
      style={{
        background: '#fff',
        borderRadius: 18,
        border: '1px solid #e2e8f0',
        padding: 20,
        boxShadow: '0 8px 28px rgba(15,23,42,0.06)',
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
      }}
    >
      {/* Header + Price badge */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <div>
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#1a6bcc', letterSpacing: '0.4px' }}>
            {autoBook ? '⚡ INSTANT QR APPOINTMENT' : 'BOOK APPOINTMENT ONLINE'}
          </div>
          <h3 style={{ fontSize: 18, fontWeight: 900, color: '#0f172a', marginTop: 2 }}>
            {doctor.clinicName || doctor.facilityName || 'Clinic Consultation'}
          </h3>
        </div>
        <span style={{
          padding: '5px 10px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 800,
          background: feeInfo.badgeBg,
          color: feeInfo.badgeColor,
          border: `1px solid ${feeInfo.badgeBorder}`,
          whiteSpace: 'nowrap',
        }}>
          {feeInfo.badge}
        </span>
      </div>

      {/* Live OPD session indicator */}
      {sessionState?.active && (
        <div style={{
          padding: '9px 12px',
          borderRadius: 10,
          background: '#ecfdf5',
          border: '1px solid #a7f3d0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 12.5,
          fontWeight: 700,
          color: '#065f46',
        }}>
          <span>🟢 Live OPD Session Active · Serving Token #{sessionState.currentToken || 1}</span>
          <span>~{sessionState.avgMinsPerPatient}m/patient</span>
        </div>
      )}

      {/* Multi-clinic location switcher (if doctor practices at multiple clinics) */}
      {clinics.length > 1 && (
        <div>
          <div style={{ fontSize: 12.5, fontWeight: 800, color: '#334155', marginBottom: 8 }}>
            Select Clinic Location ({clinics.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {clinics.map((c) => {
              const active = c.doctorId === doctor.id;
              return (
                <button
                  key={c.doctorId}
                  type="button"
                  onClick={() => void handleSelectClinic(c)}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: active ? '1.5px solid #1a6bcc' : '1px solid #e2e8f0',
                    background: active ? '#eff6ff' : '#fff',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a' }}>
                      {c.clinicName || 'Clinic'}
                    </div>
                    {c.clinicAddress && (
                      <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                        {c.clinicAddress}
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 800, color: active ? '#1a6bcc' : '#334155' }}>
                      {c.consultationFee ? formatFee(c.consultationFee) : 'Check'}
                    </div>
                    {active && <div style={{ fontSize: 10.5, fontWeight: 700, color: '#1a6bcc' }}>Selected</div>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Consultation mode switcher if doctor allows both online + offline */}
      {allowModeSwitch && (
        <div>
          <div style={{ fontSize: 12.5, fontWeight: 800, color: '#334155', marginBottom: 8 }}>
            Consultation Type
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {(['offline', 'online'] as const).map((m) => {
              const active = consultationMode === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setConsultationMode(m)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: active ? '1.5px solid #1a6bcc' : '1px solid #e2e8f0',
                    background: active ? '#eff6ff' : '#f8fafc',
                    color: active ? '#1a6bcc' : '#475569',
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  {m === 'offline' ? '🏥 Clinic Visit' : '📹 Video Consult'}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Date Picker (Calendar Dates) */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 12.5, fontWeight: 800, color: '#334155' }}>1. Choose Appointment Date</span>
          <span style={{ fontSize: 11.5, color: '#64748b' }}>Green = Available</span>
        </div>

        {calendarLoading ? (
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton" style={{ width: 92, height: 64, borderRadius: 12, flexShrink: 0 }} />
            ))}
          </div>
        ) : visibleCalendarDates.length === 0 ? (
          <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', fontSize: 13, color: '#64748b' }}>
            Schedule not published yet for upcoming days.
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
            {visibleCalendarDates.map((d) => {
              const isSelected = d.date === selectedDate;
              const isAvail = d.status === 'available';
              const isFull = d.status === 'full';
              const dtObj = new Date(`${d.date}T00:00:00Z`);
              const dayName = dtObj.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' });
              const dayNum = dtObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });

              return (
                <button
                  key={d.date}
                  type="button"
                  disabled={!isAvail}
                  onClick={() => {
                    setSelectedDate(d.date);
                    setSlots([]);
                    setSelectedSlot(null);
                  }}
                  style={{
                    minWidth: 88,
                    padding: '9px 10px',
                    borderRadius: 12,
                    border: isSelected
                      ? '2px solid #1a6bcc'
                      : isAvail
                        ? '1px solid #bbf7d0'
                        : isFull
                          ? '1px solid #fecaca'
                          : '1px solid #e2e8f0',
                    background: isSelected
                      ? '#eff6ff'
                      : isAvail
                        ? '#f0fdf4'
                        : isFull
                          ? '#fef2f2'
                          : '#f8fafc',
                    opacity: isAvail ? 1 : 0.65,
                    cursor: isAvail ? 'pointer' : 'not-allowed',
                    textAlign: 'center',
                    flexShrink: 0,
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>{dayName}</div>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', margin: '2px 0' }}>{dayNum}</div>
                  <div style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    color: isAvail ? '#15803d' : isFull ? '#dc2626' : '#94a3b8',
                  }}>
                    {isAvail
                      ? `${d.availableCount ?? ''} open`.trim()
                      : isFull
                        ? 'Full'
                        : d.isClosedToday
                          ? 'Closed'
                          : 'Off'}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Numbered Queue Slots */}
      {selectedDate && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 12.5, fontWeight: 800, color: '#334155' }}>
              2. Queue Slot ({formatSlotDateDisplay(selectedDate)})
            </span>
            {!slotsLoading && (
              <span style={{ fontSize: 11.5, fontWeight: 700, color: availableSlotsCount > 0 ? '#15803d' : '#dc2626' }}>
                {availableSlotsCount} slots left
              </span>
            )}
          </div>

          {slotsLoading ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="skeleton" style={{ height: 42, borderRadius: 10 }} />
              ))}
            </div>
          ) : slots.length === 0 ? (
            <div style={{ padding: 12, borderRadius: 10, background: '#f8fafc', fontSize: 13, color: '#64748b' }}>
              No slots configured for this date. Please try another date.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(105px, 1fr))', gap: 8, maxHeight: 196, overflowY: 'auto' }}>
              {slots.map((s) => {
                const chosen = selectedSlot?.slotNumber === s.slotNumber;
                return (
                  <button
                    key={s.slotNumber}
                    type="button"
                    disabled={!s.available}
                    onClick={() => setSelectedSlot(s)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      border: chosen
                        ? '2px solid #1a6bcc'
                        : s.available
                          ? '1px solid #cbd5e1'
                          : '1px solid #e2e8f0',
                      background: chosen ? '#eff6ff' : s.available ? '#fff' : '#f1f5f9',
                      color: s.available ? '#0f172a' : '#94a3b8',
                      cursor: s.available ? 'pointer' : 'not-allowed',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 800, color: chosen ? '#1a6bcc' : undefined }}>
                      Token #{s.slotNumber}
                    </div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      {s.available ? (s.label || s.time) : 'Booked'}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Patient Details */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 12.5, fontWeight: 800, color: '#334155' }}>3. Patient Details</span>
          {user && (
            <div style={{ display: 'flex', gap: 6 }}>
              {(['self', 'family'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setBookingFor(t);
                    if (t === 'family') {
                      setPatientNameOverride('');
                      setPatientPhoneOverride('');
                      setPatientAgeOverride('');
                    } else {
                      setPatientNameOverride(null);
                      setPatientPhoneOverride(null);
                      setPatientAgeOverride(null);
                    }
                  }}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 999,
                    fontSize: 11.5,
                    fontWeight: 700,
                    border: bookingFor === t ? '1px solid #1a6bcc' : '1px solid #e2e8f0',
                    background: bookingFor === t ? '#eff6ff' : '#fff',
                    color: bookingFor === t ? '#1a6bcc' : '#64748b',
                    cursor: 'pointer',
                  }}
                >
                  {t === 'self' ? 'Myself' : 'Family Member'}
                </button>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            type="text"
            placeholder="Patient Full Name *"
            value={patientName}
            onChange={(e) => setPatientNameOverride(e.target.value)}
            required={!user}
            maxLength={100}
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              border: '1px solid #cbd5e1',
              fontSize: 14,
              color: '#0f172a',
            }}
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.7fr 1fr', gap: 8 }}>
            <input
              type="tel"
              placeholder="Mobile (10 digits)"
              value={patientPhone}
              onChange={(e) => setPatientPhoneOverride(e.target.value.replace(/\D/g, '').slice(0, 10))}
              maxLength={10}
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid #cbd5e1',
                fontSize: 13.5,
                color: '#0f172a',
                minWidth: 0,
              }}
            />
            <input
              type="number"
              placeholder="Age"
              min={0}
              max={120}
              value={patientAge}
              onChange={(e) => setPatientAgeOverride(e.target.value)}
              style={{
                padding: '10px 10px',
                borderRadius: 10,
                border: '1px solid #cbd5e1',
                fontSize: 13.5,
                color: '#0f172a',
                minWidth: 0,
              }}
            />
            <select
              value={patientSex}
              onChange={(e) => setPatientSex(e.target.value as 'Male' | 'Female' | 'Other' | '')}
              style={{
                padding: '10px 8px',
                borderRadius: 10,
                border: '1px solid #cbd5e1',
                fontSize: 13.5,
                color: '#0f172a',
                background: '#fff',
                minWidth: 0,
              }}
            >
              <option value="">Sex (Opt.)</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <textarea
            placeholder="Symptoms or reason for visit (optional — helps doctor prepare)"
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            rows={2}
            maxLength={500}
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              border: '1px solid #cbd5e1',
              fontSize: 13.5,
              color: '#0f172a',
              resize: 'vertical',
            }}
          />
        </div>
      </div>

      {/* Two-Tier Clinic Consent */}
      <PartnerConsentBox
        bookingMode={doctor.bookingMode}
        clinicName={doctor.clinicName || doctor.facilityName}
        amountDue={feeInfo.dueNow}
        consultationFee={feeInfo.resolvedFee}
        checked={consentChecked}
        onChange={setConsentChecked}
      />

      {/* Fee Summary */}
      <div style={{
        background: '#f8fafc',
        borderRadius: 12,
        padding: '10px 14px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: 13,
      }}>
        <div>
          <div style={{ fontWeight: 700, color: '#0f172a' }}>{feeInfo.sublabel}</div>
          {selectedSlot?.serialPreview && (
            <div style={{ fontSize: 12, color: '#15803d', fontWeight: 700, marginTop: 2 }}>
              Estimated Queue Position: #{selectedSlot.serialPreview}
            </div>
          )}
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 11, color: '#64748b' }}>Pay Online Now</div>
          <div style={{ fontSize: 17, fontWeight: 900, color: feeInfo.dueNow > 0 ? '#1a6bcc' : '#15803d' }}>
            {feeInfo.dueNow > 0 ? formatFee(feeInfo.dueNow) : '₹0 (Free)'}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" style={{
          padding: '10px 12px',
          borderRadius: 10,
          background: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#b91c1c',
          fontSize: 13,
          fontWeight: 600,
        }}>
          {errorMsg}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || !selectedDate || !doctor.available || availableSlotsCount === 0}
        style={{
          width: '100%',
          padding: '14px 18px',
          borderRadius: 12,
          border: 'none',
          background:
            !selectedDate || !doctor.available || availableSlotsCount === 0
              ? '#94a3b8'
              : feeInfo.dueNow > 0
                ? 'linear-gradient(135deg, #1a6bcc, #0077b6)'
                : 'linear-gradient(135deg, #16a34a, #15803d)',
          color: '#fff',
          fontSize: 15.5,
          fontWeight: 900,
          cursor:
            submitting || !selectedDate || !doctor.available || availableSlotsCount === 0
              ? 'not-allowed'
              : 'pointer',
          boxShadow: '0 6px 20px rgba(26,107,204,0.22)',
        }}
      >
        {submitting
          ? 'Booking Appointment...'
          : !user?.uid
            ? `Verify Mobile & ${feeInfo.ctaLabel} →`
            : `${feeInfo.ctaLabel} →`}
      </button>
    </form>
  );
}
