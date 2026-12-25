'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  formatFee,
  getDoctorFeeInfo,
  getDoctorInitials,
  type CalendarDateEntry,
  type DoctorClinicOption,
  type DoctorPublicProfile,
  type SlotEntry,
} from '@/lib/doctorTypes';
import {
  FLASHMED_ANDROID_APP_URL,
  getDoctorPrimaryCity,
  slugifySeo,
} from '@/lib/doctorTaxonomy';
import DoctorBookingWidget from './DoctorBookingWidget';
import DoctorAiSummarySection from './DoctorAiSummarySection';

interface DoctorProfileViewProps {
  doctor: DoctorPublicProfile;
  clinics?: DoctorClinicOption[];
  upcomingDates?: CalendarDateEntry[];
  nextDateSlots?: SlotEntry[];
  autoBook?: boolean;
  isDeepLinkRoute?: boolean;
  canonicalSlugId?: string;
}

export default function DoctorProfileView({
  doctor,
  clinics = [],
  upcomingDates = [],
  nextDateSlots = [],
  autoBook = false,
  isDeepLinkRoute = false,
  canonicalSlugId,
}: DoctorProfileViewProps) {
  const { user } = useAuth();
  const [imgFailed, setImgFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const docId = canonicalSlugId || doctor.id;
  const photoSrc = !imgFailed ? (doctor.photos?.[0] || doctor.photoUrl || null) : null;
  const feeInfo = useMemo(() => getDoctorFeeInfo(doctor), [doctor]);

  const addressText = useMemo(() => {
    const loc = doctor.location;
    if (loc) {
      const parts = [loc.address, loc.locality, loc.city || loc.district, loc.state, loc.pinCode].filter(Boolean);
      if (parts.length > 0) return parts.join(', ');
    }
    return doctor.facilityAddress || doctor.address || 'Address confirmed after booking';
  }, [doctor]);

  const primaryCity = useMemo(() => getDoctorPrimaryCity(doctor), [doctor]);
  const primaryCitySlug = primaryCity ? slugifySeo(primaryCity) : '';
  const specialtySlug = doctor.specialty ? slugifySeo(doctor.specialty) : '';

  const mapsUrl = useMemo(() => {
    if (doctor.facilityCoordinates?.lat && doctor.facilityCoordinates?.lng) {
      return `https://www.google.com/maps/search/?api=1&query=${doctor.facilityCoordinates.lat},${doctor.facilityCoordinates.lng}`;
    }
    const q = encodeURIComponent([doctor.clinicName || doctor.facilityName, addressText].filter(Boolean).join(', '));
    return `https://www.google.com/maps/search/?api=1&query=${q}`;
  }, [addressText, doctor.clinicName, doctor.facilityCoordinates, doctor.facilityName]);

  const shareUrl = `https://flashmed.in/d/${encodeURIComponent(docId)}`;
  const appDeepLinkPath = autoBook ? `book/d/${docId}?autobook=1` : `d/${docId}`;
  const androidIntentUrl = `intent://flashmed.in/${appDeepLinkPath}#Intent;scheme=https;package=in.flashmed.app;S.browser_fallback_url=${encodeURIComponent(`https://flashmed.in/doctors/${docId}`)};end`;

  const handleShare = async () => {
    const text = `Book OPD appointment with ${doctor.name} (${doctor.specialty || 'Specialist'}) at ${doctor.clinicName || 'Clinic'} on FlashMed: ${shareUrl}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: `${doctor.name} — FlashMed`, text, url: shareUrl });
        return;
      } catch {
        // fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // non-fatal
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', color: '#0f172a', fontFamily: 'var(--font-sans, Inter, sans-serif)' }}>
      {/* Non-blocking Smart App Banner (App link on tap ONLY — web booking always works without app) */}
      {isDeepLinkRoute && !bannerDismissed && (
        <div style={{
          background: '#0f172a',
          color: '#fff',
          padding: '10px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          flexWrap: 'wrap',
          fontSize: 13,
        }}>
          <span style={{ color: '#cbd5e1' }}>
            Have the FlashMed Android app installed?
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <a
              href={androidIntentUrl}
              style={{
                padding: '5px 12px',
                borderRadius: 999,
                background: '#1a6bcc',
                color: '#fff',
                fontWeight: 700,
                fontSize: 12,
                textDecoration: 'none',
              }}
            >
              Open in App ↗
            </a>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              style={{
                background: 'none',
                border: 'none',
                color: '#94a3b8',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              Book on Web instead ✕
            </button>
          </div>
        </div>
      )}

      {/* Top Navigation */}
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
              <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>Doctor Appointments</div>
            </div>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <a
              href={FLASHMED_ANDROID_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '7px 12px',
                borderRadius: 10,
                background: '#0f172a',
                color: '#fff',
                fontSize: 12.5,
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              Download Android App
            </a>
            <Link
              href="/doctors"
              style={{ fontSize: 13.5, fontWeight: 700, color: '#475569', textDecoration: 'none', padding: '7px 10px' }}
            >
              All Doctors
            </Link>
            {user?.uid ? (
              <Link
                href="/appointments"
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
                My Appointments
              </Link>
            ) : (
              <Link
                href={`/login?redirect=${encodeURIComponent(`/doctors/${docId}`)}`}
                style={{
                  padding: '8px 14px',
                  borderRadius: 10,
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  color: '#1a6bcc',
                  fontSize: 13,
                  fontWeight: 800,
                  textDecoration: 'none',
                }}
              >
                Sign In / OTP
              </Link>
            )}
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1180, margin: '0 auto', padding: '20px 20px 56px' }}>
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 12.5, color: '#64748b', marginBottom: 18 }}>
          <Link href="/" style={{ color: '#64748b', textDecoration: 'none' }}>Home</Link>
          <span>/</span>
          <Link href="/doctors" style={{ color: '#64748b', textDecoration: 'none' }}>Doctors</Link>
          {primaryCity && primaryCitySlug && (
            <>
              <span>/</span>
              <Link
                href={`/doctors/in/${encodeURIComponent(primaryCitySlug)}`}
                style={{ color: '#64748b', textDecoration: 'none' }}
              >
                {primaryCity}
              </Link>
            </>
          )}
          {doctor.specialty && specialtySlug && (
            <>
              <span>/</span>
              <Link
                href={
                  primaryCitySlug
                    ? `/doctors/in/${encodeURIComponent(primaryCitySlug)}/${encodeURIComponent(specialtySlug)}`
                    : `/doctors/specialty/${encodeURIComponent(specialtySlug)}`
                }
                style={{ color: '#64748b', textDecoration: 'none' }}
              >
                {primaryCity ? `${doctor.specialty} in ${primaryCity}` : doctor.specialty}
              </Link>
            </>
          )}
          <span>/</span>
          <span style={{ color: '#0f172a', fontWeight: 700 }}>{doctor.name}</span>
        </nav>

        <div className="doctor-profile-grid">
          {/* LEFT COLUMN: Profile Details, Location, Qualifications, Reviews */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Doctor Hero Profile Card */}
            <section style={{
              background: '#fff',
              borderRadius: 20,
              border: '1px solid #e2e8f0',
              padding: 24,
              boxShadow: '0 4px 18px rgba(15,23,42,0.04)',
            }}>
              <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                {photoSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoSrc}
                    alt={`${doctor.name} — ${doctor.specialty || 'Doctor'}`}
                    onError={() => setImgFailed(true)}
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: 20,
                      objectFit: 'cover',
                      border: '2px solid #e2e8f0',
                      flexShrink: 0,
                      background: '#f1f5f9',
                    }}
                  />
                ) : (
                  <div style={{
                    width: 96,
                    height: 96,
                    borderRadius: 20,
                    background: 'linear-gradient(135deg, #1a6bcc, #0077b6)',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 30,
                    fontWeight: 900,
                    flexShrink: 0,
                  }}>
                    {getDoctorInitials(doctor.name)}
                  </div>
                )}

                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                    <span style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      color: '#1d4ed8',
                      fontSize: 12,
                      fontWeight: 800,
                    }}>
                      {doctor.specialty || 'General Physician'}
                    </span>
                    <span style={{
                      padding: '4px 10px',
                      borderRadius: 999,
                      background: doctor.available ? '#ecfdf5' : '#fef2f2',
                      border: `1px solid ${doctor.available ? '#a7f3d0' : '#fecaca'}`,
                      color: doctor.available ? '#047857' : '#b91c1c',
                      fontSize: 12,
                      fontWeight: 700,
                    }}>
                      {doctor.available ? '● Accepting Appointments' : '○ Temporarily Offline'}
                    </span>
                    {doctor.doctorCode && (
                      <span style={{
                        padding: '4px 10px',
                        borderRadius: 999,
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        color: '#475569',
                        fontSize: 11.5,
                        fontWeight: 700,
                      }}>
                        ID: {doctor.doctorCode}
                      </span>
                    )}
                  </div>

                  <h1 style={{ fontSize: 'clamp(22px, 3vw, 28px)', fontWeight: 900, color: '#0f172a', margin: 0, lineHeight: 1.2 }}>
                    {doctor.name}
                  </h1>

                  {doctor.qualifications && (
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#475569', marginTop: 4 }}>
                      {doctor.qualifications}
                    </div>
                  )}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 12, fontSize: 13.5, color: '#334155', fontWeight: 600 }}>
                    {doctor.experience != null && Number(doctor.experience) > 0 && (
                      <span>🩺 {doctor.experience}+ yrs experience</span>
                    )}
                    {doctor.rating != null && Number(doctor.rating) > 0 && (
                      <span>
                        ⭐ {Number(doctor.rating).toFixed(1)}
                        {doctor.ratingCount ? ` (${doctor.ratingCount} ratings)` : ''}
                      </span>
                    )}
                    {doctor.consultationFee != null && Number(doctor.consultationFee) > 0 && (
                      <span>💰 Consultation: {formatFee(doctor.consultationFee)}</span>
                    )}
                  </div>

                  {/* Share Actions */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
                    <button
                      type="button"
                      onClick={() => void handleShare()}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 10,
                        border: '1px solid #cbd5e1',
                        background: '#fff',
                        color: '#0f172a',
                        fontSize: 13,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {copied ? '✓ Profile Link Copied' : '🔗 Share Doctor Profile'}
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`Book OPD appointment with ${doctor.name} (${doctor.specialty || 'Doctor'}) on FlashMed: ${shareUrl}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        padding: '8px 14px',
                        borderRadius: 10,
                        border: '1px solid #bbf7d0',
                        background: '#f0fdf4',
                        color: '#15803d',
                        fontSize: 13,
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      Share via WhatsApp
                    </a>
                  </div>
                </div>
              </div>
            </section>

            {/* Quick Mobile Booking CTA Anchor (for mobile users on profile view) */}
            {!autoBook && (
              <div className="mobile-book-jump">
                <a
                  href="#book-slot-panel"
                  style={{
                    display: 'block',
                    textAlign: 'center',
                    padding: '13px 16px',
                    borderRadius: 14,
                    background: 'linear-gradient(135deg, #1a6bcc, #0077b6)',
                    color: '#fff',
                    fontWeight: 900,
                    fontSize: 15,
                    textDecoration: 'none',
                    boxShadow: '0 6px 18px rgba(26,107,204,0.24)',
                  }}
                >
                  Select Date &amp; Book Appointment ({feeInfo.badge}) ↓
                </a>
              </div>
            )}

            {/* Clinic Location & Hours */}
            <section style={{
              background: '#fff',
              borderRadius: 18,
              border: '1px solid #e2e8f0',
              padding: 22,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 900, color: '#0f172a', margin: 0 }}>
                    🏥 {doctor.clinic?.name || doctor.clinicName || doctor.facilityName || 'Primary Practice Clinic'}
                  </h2>
                  <p style={{ fontSize: 13.5, color: '#475569', marginTop: 6, lineHeight: 1.55 }}>
                    {addressText}
                  </p>
                  {doctor.clinic?.hours && (
                    <p style={{ fontSize: 13, color: '#64748b', marginTop: 6 }}>
                      <strong>Timings:</strong> {doctor.clinic.hours}
                      {doctor.clinic.days ? ` (${doctor.clinic.days})` : ''}
                    </p>
                  )}
                </div>

                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: '8px 14px',
                    borderRadius: 10,
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    color: '#1a6bcc',
                    fontSize: 13,
                    fontWeight: 700,
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Google Maps ↗
                </a>
              </div>
            </section>

            {/* About Doctor */}
            {doctor.about && (
              <section style={{
                background: '#fff',
                borderRadius: 18,
                border: '1px solid #e2e8f0',
                padding: 22,
              }}>
                <h2 style={{ fontSize: 16, fontWeight: 900, color: '#0f172a', marginBottom: 8 }}>
                  About {doctor.name}
                </h2>
                <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                  {doctor.about}
                </p>
              </section>
            )}

            {/* Specialties Tag List */}
            {Array.isArray(doctor.specialties) && doctor.specialties.length > 0 && (
              <section style={{
                background: '#fff',
                borderRadius: 18,
                border: '1px solid #e2e8f0',
                padding: 22,
              }}>
                <h2 style={{ fontSize: 16, fontWeight: 900, color: '#0f172a', marginBottom: 10 }}>
                  Areas of Specialization
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {doctor.specialties.map((sp) => (
                    <span
                      key={sp}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 999,
                        background: '#f1f5f9',
                        color: '#334155',
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      {sp}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Verified Patient Reviews */}
            {Array.isArray(doctor.reviews) && doctor.reviews.length > 0 && (
              <section style={{
                background: '#fff',
                borderRadius: 18,
                border: '1px solid #e2e8f0',
                padding: 22,
              }}>
                <h2 style={{ fontSize: 16, fontWeight: 900, color: '#0f172a', marginBottom: 14 }}>
                  Verified Patient Reviews ({doctor.reviews.length})
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {doctor.reviews.map((rev, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: 14,
                        borderRadius: 12,
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>
                          {rev.reviewerName || 'Verified Patient'}
                        </span>
                        <span style={{ fontSize: 13, fontWeight: 800, color: '#d97706' }}>
                          {'★'.repeat(Math.min(5, Math.max(1, rev.rating)))}
                        </span>
                      </div>
                      {rev.review && (
                        <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.55 }}>{rev.review}</p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            <DoctorAiSummarySection
              doctor={doctor}
              clinics={clinics}
              upcomingDates={upcomingDates}
              nextDateSlots={nextDateSlots}
            />
          </div>

          {/* RIGHT COLUMN: Sticky Web Booking Panel (even without the mobile app!) */}
          <aside id="book-slot-panel" className="doctor-booking-aside">
            <DoctorBookingWidget
              key={doctor.id}
              doctor={doctor}
              initialClinics={clinics}
              initialCalendarDates={upcomingDates}
              initialSlots={nextDateSlots}
              autoBook={autoBook}
            />
          </aside>
        </div>
      </main>

      <style jsx>{`
        .doctor-profile-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
          gap: 24px;
          align-items: start;
        }
        .doctor-booking-aside {
          position: sticky;
          top: 84px;
        }
        .mobile-book-jump {
          display: none;
        }
        @media (max-width: 960px) {
          .doctor-profile-grid {
            grid-template-columns: 1fr;
          }
          .doctor-booking-aside {
            position: static;
            order: ${autoBook ? -1 : 1};
          }
          .mobile-book-jump {
            display: block;
          }
        }
      `}</style>
    </div>
  );
}
