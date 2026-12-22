'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  DOCTOR_CODE_REGEX,
  DOCTOR_SPECIALTIES,
  SYMPTOM_INTENT_CHIPS,
  getDoctorFeeInfo,
  getDoctorInitials,
  getTomorrowIST,
  matchSymptomSpecialty,
  type DoctorPublicProfile,
  type DoctorSummary,
} from '@/lib/doctorTypes';
import { matchesDoctorSpecialtySlug } from '@/lib/doctorTaxonomy';
import DoctorBookingWidget from './DoctorBookingWidget';

interface DoctorDirectoryClientProps {
  initialDoctors?: DoctorSummary[];
  initialQuery?: string;
  initialSpecialty?: string;
  enableBookingModal?: boolean;
  title?: string;
  subtitle?: string;
}

function DoctorCard({
  doc,
  onQuickBook,
}: {
  doc: DoctorSummary;
  onQuickBook?: (doc: DoctorSummary) => void;
}) {
  const [imgErr, setImgErr] = useState(false);
  const fee = getDoctorFeeInfo(doc);
  const photo = !imgErr ? (doc.photos?.[0] || doc.photoUrl || null) : null;
  const clinicLabel = doc.clinicName || doc.facilityName || 'Partner Clinic';
  const addressLabel = doc.facilityAddress || doc.address || '';

  return (
    <article style={{
      background: '#fff',
      borderRadius: 18,
      border: '1px solid #e2e8f0',
      padding: 18,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      gap: 14,
      boxShadow: '0 4px 16px rgba(15,23,42,0.04)',
      transition: 'border-color 150ms, transform 150ms',
    }}>
      <div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <Link href={`/doctors/${encodeURIComponent(doc.id)}`} style={{ flexShrink: 0, textDecoration: 'none' }}>
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photo}
                alt={doc.name}
                onError={() => setImgErr(true)}
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  objectFit: 'cover',
                  border: '1px solid #e2e8f0',
                  background: '#f1f5f9',
                }}
              />
            ) : (
              <div style={{
                width: 64,
                height: 64,
                borderRadius: 16,
                background: 'linear-gradient(135deg, #1a6bcc, #0077b6)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: 20,
              }}>
                {getDoctorInitials(doc.name)}
              </div>
            )}
          </Link>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
              <Link
                href={`/doctors/${encodeURIComponent(doc.id)}`}
                style={{
                  fontSize: 16.5,
                  fontWeight: 900,
                  color: '#0f172a',
                  textDecoration: 'none',
                  lineHeight: 1.25,
                }}
              >
                {doc.name}
              </Link>
              {doc.rating != null && Number(doc.rating) > 0 && (
                <span style={{
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: '#fef3c7',
                  color: '#b45309',
                  fontSize: 11.5,
                  fontWeight: 800,
                  flexShrink: 0,
                }}>
                  ★ {Number(doc.rating).toFixed(1)}
                </span>
              )}
            </div>

            <div style={{ fontSize: 13, fontWeight: 700, color: '#1a6bcc', marginTop: 3 }}>
              {doc.specialty || 'General Physician'}
              {doc.experience != null && Number(doc.experience) > 0 ? ` · ${doc.experience}+ yrs` : ''}
            </div>

            {doc.qualifications && (
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {doc.qualifications}
              </div>
            )}
          </div>
        </div>

        <div style={{
          marginTop: 12,
          padding: '10px 12px',
          borderRadius: 12,
          background: '#f8fafc',
          border: '1px solid #f1f5f9',
          fontSize: 12.5,
          color: '#334155',
        }}>
          <div style={{ fontWeight: 700, color: '#0f172a' }}>🏥 {clinicLabel}</div>
          {addressLabel && (
            <div style={{ color: '#64748b', marginTop: 2, lineHeight: 1.4 }}>{addressLabel}</div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, flexWrap: 'wrap', gap: 6 }}>
            <span style={{ fontWeight: 700, color: fee.badgeColor }}>{fee.badge}</span>
            {doc.availableSlots != null && (
              <span style={{ color: '#15803d', fontWeight: 700 }}>
                {doc.availableSlots} slots open tomorrow
              </span>
            )}
            {doc.distanceKm != null && (
              <span style={{ color: '#64748b', fontWeight: 600 }}>
                {Number(doc.distanceKm).toFixed(1)} km away
              </span>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        {onQuickBook ? (
          <button
            type="button"
            onClick={() => onQuickBook(doc)}
            style={{
              flex: 1,
              padding: '10px 14px',
              borderRadius: 10,
              border: 'none',
              background: '#1a6bcc',
              color: '#fff',
              fontSize: 13.5,
              fontWeight: 800,
              cursor: 'pointer',
            }}
          >
            Book Slot →
          </button>
        ) : (
          <Link
            href={`/doctors/${encodeURIComponent(doc.id)}`}
            style={{
              flex: 1,
              padding: '10px 14px',
              borderRadius: 10,
              background: '#1a6bcc',
              color: '#fff',
              fontSize: 13.5,
              fontWeight: 800,
              textAlign: 'center',
              textDecoration: 'none',
            }}
          >
            Book Online →
          </Link>
        )}
        <Link
          href={`/doctors/${encodeURIComponent(doc.id)}`}
          style={{
            padding: '10px 12px',
            borderRadius: 10,
            border: '1px solid #cbd5e1',
            background: '#fff',
            color: '#334155',
            fontSize: 13,
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          Profile
        </Link>
      </div>
    </article>
  );
}

export default function DoctorDirectoryClient({
  initialDoctors = [],
  initialQuery = '',
  initialSpecialty = 'All',
  enableBookingModal = false,
  title = 'Find & Book Verified Doctors',
  subtitle = 'Search specialists by name, symptom, clinic, city, or 10-character Doctor Code',
}: DoctorDirectoryClientProps) {
  const urlSearchParams = useSearchParams();
  const [doctors, setDoctors] = useState<DoctorSummary[]>(initialDoctors);
  const [tomorrowDoctors, setTomorrowDoctors] = useState<DoctorSummary[]>([]);
  const [fetchPending, setFetchPending] = useState(initialDoctors.length === 0);
  const [queryText, setQueryText] = useState(
    () => initialQuery || urlSearchParams?.get('q') || '',
  );
  const [specialty, setSpecialty] = useState(
    () =>
      (initialSpecialty && initialSpecialty !== 'All'
        ? initialSpecialty
        : urlSearchParams?.get('specialty')) || 'All',
  );
  const [onlyTomorrow, setOnlyTomorrow] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [modalDoctor, setModalDoctor] = useState<DoctorPublicProfile | null>(null);

  const hasInitialDoctors = initialDoctors.length > 0;
  const loading = fetchPending && doctors.length === 0;

  // Fetch global doctor list when initial SSR list absent, Doctor Code typed, or GPS granted
  useEffect(() => {
    const trimmed = queryText.trim();
    const isCodeSearch = DOCTOR_CODE_REGEX.test(trimmed);
    const shouldFetch = !hasInitialDoctors || isCodeSearch || Boolean(coords);
    if (!shouldFetch) return;

    const controller = new AbortController();
    const params = new URLSearchParams();
    params.set('noRadius', '1');
    if (isCodeSearch) {
      params.set('doctorCode', trimmed.toUpperCase());
    } else if (trimmed.length >= 2 && !hasInitialDoctors) {
      params.set('q', trimmed);
    }
    if (coords) {
      params.set('lat', String(coords.lat));
      params.set('lng', String(coords.lng));
    }

    fetch(`/api/proxy/doctors?${params.toString()}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.doctors)) {
          setDoctors(d.doctors);
        }
      })
      .catch(() => {})
      .finally(() => setFetchPending(false));

    return () => controller.abort();
  }, [coords, hasInitialDoctors, queryText]);

  // Fetch Available Tomorrow doctors
  useEffect(() => {
    const controller = new AbortController();
    const tomorrow = getTomorrowIST();
    const qs = new URLSearchParams({ date: tomorrow, limit: '24' });
    if (coords) {
      qs.set('lat', String(coords.lat));
      qs.set('lng', String(coords.lng));
    }
    fetch(`/api/proxy/doctors/available-on?${qs.toString()}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.doctors)) {
          setTomorrowDoctors(d.doctors);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [coords]);

  const requestLocation = () => {
    if (!navigator.geolocation) return;
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocLoading(false);
      },
      () => setLocLoading(false),
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  const suggestedSpecialty = useMemo(() => {
    if (specialty !== 'All' || !queryText.trim()) return null;
    return matchSymptomSpecialty(queryText);
  }, [queryText, specialty]);

  const visibleDoctors = useMemo(() => {
    const source = onlyTomorrow && tomorrowDoctors.length > 0 ? tomorrowDoctors : doctors;
    const qLow = queryText.trim().toLowerCase();
    const isCode = DOCTOR_CODE_REGEX.test(queryText.trim());

    return source.filter((d) => {
      if (specialty !== 'All' && !matchesDoctorSpecialtySlug(d, specialty)) {
        return false;
      }
      if (!qLow) return true;
      if (isCode) {
        return String(d.doctorCode || '').toUpperCase() === queryText.trim().toUpperCase();
      }
      const haystack = [
        d.name,
        d.specialty,
        ...(Array.isArray(d.specialties) ? d.specialties : []),
        d.qualifications,
        d.clinicName,
        d.facilityName,
        d.facilityAddress,
        d.address,
        d.doctorCode,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      if (haystack.includes(qLow)) return true;

      // Multi-term natural query support (e.g. "best dentist in dhuliyan")
      const STOP = new Set(['best', 'top', 'good', 'in', 'at', 'near', 'me', 'the', 'for', 'doctor', 'doctors', 'dr', 'flashmed']);
      const tokens = qLow.split(/\s+/).filter((t) => t.length >= 2 && !STOP.has(t));
      if (tokens.length > 0 && tokens.every((tok) => {
        if (haystack.includes(tok) || matchesDoctorSpecialtySlug(d, tok)) return true;
        const symSpec = matchSymptomSpecialty(tok);
        return symSpec ? matchesDoctorSpecialtySlug(d, symSpec) : false;
      })) {
        return true;
      }

      const matchedSpec = matchSymptomSpecialty(qLow);
      return matchedSpec ? matchesDoctorSpecialtySlug(d, matchedSpec) : false;
    });
  }, [doctors, onlyTomorrow, queryText, specialty, tomorrowDoctors]);

  const openModalForDoctor = async (doc: DoctorSummary) => {
    setModalDoctor(doc as DoctorPublicProfile);
    try {
      const r = await fetch(`/api/proxy/public-profile?type=doctor&id=${encodeURIComponent(doc.id)}`);
      if (r.ok) {
        const data = await r.json();
        if (data?.doctor) setModalDoctor(data.doctor);
      }
    } catch {
      // keep summary doctor if network slow
    }
  };

  return (
    <div>
      {/* Header + Search */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <h1 style={{ fontSize: 'clamp(22px, 3.2vw, 30px)', fontWeight: 900, color: '#0f172a', margin: 0 }}>
              {title}
            </h1>
            <p style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>{subtitle}</p>
          </div>

          <button
            type="button"
            onClick={requestLocation}
            disabled={locLoading}
            style={{
              padding: '9px 14px',
              borderRadius: 10,
              border: '1px solid #bfdbfe',
              background: coords ? '#ecfdf5' : '#eff6ff',
              color: coords ? '#047857' : '#1a6bcc',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {locLoading ? 'Detecting location...' : coords ? '📍 Sorted by Distance' : '📍 Sort by Nearest Clinic'}
          </button>
        </div>

        {/* Search Input + Tomorrow Toggle */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search doctor name, clinic, city, symptom (e.g. chest pain), or Doctor ID (ABCD123456)..."
            style={{
              flex: '1 1 320px',
              padding: '13px 16px',
              borderRadius: 12,
              border: '1.5px solid #cbd5e1',
              background: '#fff',
              fontSize: 14.5,
              color: '#0f172a',
              outline: 'none',
            }}
          />

          <button
            type="button"
            onClick={() => setOnlyTomorrow((v) => !v)}
            style={{
              padding: '12px 16px',
              borderRadius: 12,
              border: onlyTomorrow ? '1.5px solid #16a34a' : '1.5px solid #cbd5e1',
              background: onlyTomorrow ? '#f0fdf4' : '#fff',
              color: onlyTomorrow ? '#15803d' : '#334155',
              fontSize: 13.5,
              fontWeight: 800,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {onlyTomorrow ? '✓ Open Tomorrow' : '🗓 Available Tomorrow'}
          </button>
        </div>

        {/* Symptom Quick Intent Chips */}
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6, marginBottom: 8 }}>
          {SYMPTOM_INTENT_CHIPS.slice(0, 8).map((chip) => {
            const active = specialty === chip.specialty;
            return (
              <button
                key={chip.label}
                type="button"
                onClick={() => setSpecialty(active ? 'All' : chip.specialty)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  border: active ? '1px solid #1a6bcc' : '1px solid #e2e8f0',
                  background: active ? '#eff6ff' : '#fff',
                  color: active ? '#1a6bcc' : '#475569',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Specialty Filter Pills */}
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 6 }}>
          {DOCTOR_SPECIALTIES.map((sp) => {
            const active = specialty === sp;
            return (
              <button
                key={sp}
                type="button"
                onClick={() => setSpecialty(sp)}
                style={{
                  padding: '6px 13px',
                  borderRadius: 10,
                  border: 'none',
                  background: active ? '#0f172a' : '#e2e8f0',
                  color: active ? '#fff' : '#334155',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {sp}
              </button>
            );
          })}
        </div>
      </div>

      {/* Symptom suggestion hint */}
      {suggestedSpecialty && (
        <div style={{
          padding: '10px 14px',
          borderRadius: 12,
          background: '#eff6ff',
          border: '1px solid #bfdbfe',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          marginBottom: 16,
          flexWrap: 'wrap',
        }}>
          <span style={{ fontSize: 13.5, color: '#1e40af', fontWeight: 600 }}>
            Showing results relevant to <strong>{suggestedSpecialty}</strong> based on your symptom query.
          </span>
          <button
            type="button"
            onClick={() => setSpecialty(suggestedSpecialty)}
            style={{
              padding: '5px 12px',
              borderRadius: 8,
              border: 'none',
              background: '#1a6bcc',
              color: '#fff',
              fontSize: 12.5,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Filter {suggestedSpecialty} only
          </button>
        </div>
      )}

      {/* Results count */}
      <div style={{ fontSize: 13, fontWeight: 700, color: '#64748b', marginBottom: 14 }}>
        {loading
          ? 'Finding available doctors...'
          : `Showing ${visibleDoctors.length} verified doctor${visibleDoctors.length === 1 ? '' : 's'}`}
      </div>

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="skeleton" style={{ height: 220, borderRadius: 18 }} />
          ))}
        </div>
      ) : visibleDoctors.length === 0 ? (
        <div style={{
          background: '#fff',
          borderRadius: 18,
          border: '1px solid #e2e8f0',
          padding: '48px 24px',
          textAlign: 'center',
        }}>
          <div style={{ fontSize: 44, marginBottom: 10 }}>🩺</div>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginBottom: 6 }}>No matching doctors found</h3>
          <p style={{ fontSize: 14, color: '#64748b', marginBottom: 16 }}>
            Try clearing filters, checking spelling, or searching by specialty like General Physician or Cardiologist.
          </p>
          <button
            type="button"
            onClick={() => {
              setQueryText('');
              setSpecialty('All');
              setOnlyTomorrow(false);
            }}
            style={{
              padding: '10px 18px',
              borderRadius: 10,
              border: 'none',
              background: '#1a6bcc',
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Show All Doctors
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 16 }}>
          {visibleDoctors.map((doc) => (
            <DoctorCard
              key={doc.id}
              doc={doc}
              onQuickBook={enableBookingModal ? (d) => void openModalForDoctor(d) : undefined}
            />
          ))}
        </div>
      )}

      {/* Quick Booking Modal (used on authenticated /doctor workspace) */}
      {modalDoctor && (
        <div className="modal-backdrop" onClick={() => setModalDoctor(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 580 }}>
            <div className="modal-header">
              <div>
                <div className="modal-title">{modalDoctor.name}</div>
                <div style={{ fontSize: 12.5, color: '#64748b' }}>
                  {modalDoctor.specialty || 'Specialist'}
                  {modalDoctor.clinicName ? ` · ${modalDoctor.clinicName}` : ''}
                </div>
              </div>
              <button type="button" className="modal-close" onClick={() => setModalDoctor(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ padding: 16 }}>
              <DoctorBookingWidget key={modalDoctor.id} doctor={modalDoctor} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
