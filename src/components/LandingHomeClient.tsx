'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  DOCTOR_SPECIALTIES,
  SYMPTOM_INTENT_CHIPS,
  getDoctorFeeInfo,
  getDoctorInitials,
  type DoctorSummary,
} from '@/lib/doctorTypes';
import {
  FLASHMED_ANDROID_APP_URL,
  buildDoctorTaxonomy,
  slugifySeo,
} from '@/lib/doctorTaxonomy';

interface LandingHomeClientProps {
  initialDoctors: DoctorSummary[];
}

export default function LandingHomeClient({ initialDoctors }: LandingHomeClientProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [searchInput, setSearchInput] = useState('');
  const [failedPhotoIds, setFailedPhotoIds] = useState<Record<string, boolean>>({});
  const taxonomy = buildDoctorTaxonomy(initialDoctors);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) {
      router.push('/doctors');
      return;
    }
    router.push(`/doctors?q=${encodeURIComponent(q)}`);
  };

  const featuredDoctors = initialDoctors.slice(0, 6);

  return (
    <div style={{ minHeight: '100vh', background: '#ffffff', color: '#0f172a', fontFamily: 'var(--font-sans, Inter, sans-serif)' }}>
      {/* Header */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'rgba(255,255,255,0.92)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid #e2e8f0',
      }}>
        <div style={{
          maxWidth: 1180,
          margin: '0 auto',
          padding: '12px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
        }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <Image
              src="/bgless_logo.png"
              alt="FlashMed Logo"
              width={36}
              height={36}
              style={{ borderRadius: 10, objectFit: 'contain' }}
              priority
            />
            <div>
              <div style={{ fontWeight: 900, fontSize: 18, color: '#0f172a', lineHeight: 1.1 }}>FlashMed</div>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#1a6bcc' }}>Doctor &amp; Clinic Appointments</div>
            </div>
          </Link>

          <nav style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Link href="/doctors" style={{ fontSize: 14, fontWeight: 700, color: '#334155', textDecoration: 'none' }}>
              Find Doctors
            </Link>
            <Link href="/articles" className="hide-mobile" style={{ fontSize: 14, fontWeight: 600, color: '#64748b', textDecoration: 'none' }}>
              Health Guides
            </Link>
            <Link href="/faqs" className="hide-mobile" style={{ fontSize: 14, fontWeight: 600, color: '#64748b', textDecoration: 'none' }}>
              FAQs
            </Link>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <a
              href={FLASHMED_ANDROID_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hide-mobile"
              style={{
                padding: '9px 14px',
                borderRadius: 10,
                background: '#0f172a',
                color: '#fff',
                fontSize: 13,
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              Download Android App
            </a>
            {user?.uid ? (
              <Link
                href="/appointments"
                style={{
                  padding: '9px 16px',
                  borderRadius: 10,
                  background: '#1a6bcc',
                  color: '#fff',
                  fontSize: 13.5,
                  fontWeight: 800,
                  textDecoration: 'none',
                }}
              >
                My Appointments
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  style={{
                    padding: '9px 14px',
                    borderRadius: 10,
                    border: '1px solid #cbd5e1',
                    background: '#fff',
                    color: '#0f172a',
                    fontSize: 13.5,
                    fontWeight: 700,
                    textDecoration: 'none',
                  }}
                >
                  Login
                </Link>
                <Link
                  href="/doctors"
                  style={{
                    padding: '9px 16px',
                    borderRadius: 10,
                    background: '#1a6bcc',
                    color: '#fff',
                    fontSize: 13.5,
                    fontWeight: 800,
                    textDecoration: 'none',
                  }}
                >
                  Book Doctor
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section style={{
        background: 'linear-gradient(170deg, #eff6ff 0%, #ffffff 65%, #f0fdf4 100%)',
        padding: '48px 20px 56px',
        borderBottom: '1px solid #f1f5f9',
      }}>
        <div style={{ maxWidth: 920, margin: '0 auto', textAlign: 'center' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '5px 14px',
            borderRadius: 999,
            background: '#dbeafe',
            color: '#1d4ed8',
            fontSize: 12,
            fontWeight: 800,
            marginBottom: 16,
          }}>
            🩺 INSTANT OPD SLOT BOOKING &amp; LIVE QUEUE TRACKING
          </div>

          <h1 style={{
            fontSize: 'clamp(30px, 5vw, 50px)',
            fontWeight: 900,
            color: '#0f172a',
            lineHeight: 1.12,
            letterSpacing: '-0.8px',
            margin: '0 0 14px',
          }}>
            Book Verified Doctors Online — Directly on Web or App
          </h1>

          <p style={{
            fontSize: 'clamp(15px, 2vw, 18px)',
            color: '#475569',
            maxWidth: 680,
            margin: '0 auto 28px',
            lineHeight: 1.6,
          }}>
            Search doctors by name, clinic, city, symptom, or 10-character Doctor ID. View open OPD dates,
            reserve your queue token number, and track live chamber status without downloading the app.
          </p>

          {/* Search Form */}
          <form
            onSubmit={handleSearchSubmit}
            style={{
              maxWidth: 740,
              margin: '0 auto 20px',
              background: '#fff',
              borderRadius: 16,
              border: '1.5px solid #cbd5e1',
              boxShadow: '0 14px 36px rgba(26,107,204,0.1)',
              padding: 7,
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search doctor name, clinic, specialty, or Doctor Code (e.g. ABCD123456)..."
              style={{
                flex: '1 1 280px',
                border: 'none',
                outline: 'none',
                padding: '12px 14px',
                fontSize: 15,
                color: '#0f172a',
                background: 'transparent',
              }}
            />
            <button
              type="submit"
              style={{
                padding: '13px 24px',
                borderRadius: 11,
                border: 'none',
                background: 'linear-gradient(135deg, #1a6bcc, #0077b6)',
                color: '#fff',
                fontSize: 15,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Find Doctors →
            </button>
          </form>

          {/* Popular Symptom / Specialty Quick Links */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
            {SYMPTOM_INTENT_CHIPS.slice(0, 6).map((chip) => (
              <Link
                key={chip.label}
                href={`/doctors?specialty=${encodeURIComponent(chip.specialty)}`}
                style={{
                  padding: '7px 13px',
                  borderRadius: 999,
                  background: '#fff',
                  border: '1px solid #e2e8f0',
                  color: '#334155',
                  fontSize: 12.5,
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                {chip.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Verified Doctors */}
      <section style={{ maxWidth: 1180, margin: '0 auto', padding: '44px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', margin: 0 }}>
              Verified Doctors Ready for OPD Booking
            </h2>
            <p style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>
              Select any specialist to inspect live slot availability and confirm your appointment online.
            </p>
          </div>
          <Link
            href="/doctors"
            style={{
              padding: '9px 16px',
              borderRadius: 10,
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              color: '#1a6bcc',
              fontWeight: 800,
              fontSize: 13.5,
              textDecoration: 'none',
            }}
          >
            View Full Directory ({initialDoctors.length || 'All'}) →
          </Link>
        </div>

        {featuredDoctors.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 16 }}>
            {featuredDoctors.map((doc) => {
              const fee = getDoctorFeeInfo(doc);
              const photo = !failedPhotoIds[doc.id] ? (doc.photos?.[0] || doc.photoUrl || null) : null;
              return (
                <Link
                  key={doc.id}
                  href={`/doctors/${encodeURIComponent(doc.id)}`}
                  style={{
                    background: '#fff',
                    borderRadius: 18,
                    border: '1px solid #e2e8f0',
                    padding: 18,
                    textDecoration: 'none',
                    color: '#0f172a',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 12,
                    boxShadow: '0 4px 16px rgba(15,23,42,0.04)',
                  }}
                >
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    {photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photo}
                        alt={doc.name}
                        onError={() => setFailedPhotoIds((prev) => ({ ...prev, [doc.id]: true }))}
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: 14,
                          objectFit: 'cover',
                          background: '#f1f5f9',
                          flexShrink: 0,
                        }}
                      />
                    ) : (
                      <div style={{
                        width: 56,
                        height: 56,
                        borderRadius: 14,
                        background: 'linear-gradient(135deg, #1a6bcc, #0077b6)',
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                        fontSize: 18,
                        flexShrink: 0,
                      }}>
                        {getDoctorInitials(doc.name)}
                      </div>
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>{doc.name}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#1a6bcc' }}>
                        {doc.specialty || 'General Physician'}
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {doc.clinicName || doc.facilityName || 'Verified Clinic'}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
                    <span style={{ fontSize: 12.5, fontWeight: 800, color: fee.badgeColor }}>{fee.badge}</span>
                    <span style={{ fontSize: 13, fontWeight: 800, color: '#1a6bcc' }}>Book Slot →</span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div style={{ padding: 28, borderRadius: 16, background: '#f8fafc', border: '1px solid #e2e8f0', textAlign: 'center' }}>
            <Link href="/doctors" style={{ color: '#1a6bcc', fontWeight: 800, textDecoration: 'none' }}>
              Open Live Doctor Directory →
            </Link>
          </div>
        )}
      </section>

      {/* Browse by Specialty */}
      <section style={{ background: '#f8fafc', padding: '40px 20px', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ maxWidth: 1180, margin: '0 auto' }}>
          <h2 style={{ fontSize: 22, fontWeight: 900, color: '#0f172a', marginBottom: 16 }}>
            Browse by Medical Specialty
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {DOCTOR_SPECIALTIES.filter((s) => s !== 'All').map((sp) => (
              <Link
                key={sp}
                href={`/doctors/specialty/${encodeURIComponent(slugifySeo(sp))}`}
                style={{
                  padding: '10px 16px',
                  borderRadius: 12,
                  background: '#fff',
                  border: '1px solid #e2e8f0',
                  color: '#0f172a',
                  fontSize: 13.5,
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                {sp}
              </Link>
            ))}
          </div>

          {taxonomy.cities.length > 0 && (
            <div style={{ marginTop: 28 }}>
              <h3 style={{ fontSize: 17, fontWeight: 900, color: '#0f172a', marginBottom: 12 }}>
                Doctors &amp; Clinics by City
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                {taxonomy.cities.slice(0, 18).map((c) => (
                  <Link
                    key={c.slug}
                    href={`/doctors/in/${encodeURIComponent(c.slug)}`}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 999,
                      background: '#fff',
                      border: '1px solid #cbd5e1',
                      color: '#0f172a',
                      fontSize: 13,
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    Doctors in {c.name} ({c.count})
                  </Link>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {taxonomy.citySpecialtyPairs.slice(0, 24).map((pair) => (
                  <Link
                    key={`${pair.citySlug}-${pair.specialtySlug}`}
                    href={`/doctors/in/${encodeURIComponent(pair.citySlug)}/${encodeURIComponent(pair.specialtySlug)}`}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 10,
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      color: '#1d4ed8',
                      fontSize: 12.5,
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    {pair.specialtyName} in {pair.cityName}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Android App Download Strip */}
      <section style={{ maxWidth: 1180, margin: '28px auto 0', padding: '0 20px' }}>
        <div style={{
          background: 'linear-gradient(135deg, #0f172a, #1e3a8a)',
          borderRadius: 20,
          padding: '26px 24px',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
        }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#93c5fd', marginBottom: 4 }}>FLASHMED ON GOOGLE PLAY</div>
            <h2 style={{ fontSize: 21, fontWeight: 900, margin: '0 0 6px' }}>Get the FlashMed Android App</h2>
            <p style={{ fontSize: 13.5, color: '#cbd5e1', margin: 0 }}>
              Instant QR OPD check-in, live chamber queue notifications, and saved clinic visits.
            </p>
          </div>
          <a
            href={FLASHMED_ANDROID_APP_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              padding: '13px 22px',
              borderRadius: 12,
              background: '#ffffff',
              color: '#0f172a',
              fontSize: 14.5,
              fontWeight: 900,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            Download the Android App →
          </a>
        </div>
      </section>

      {/* How Web & QR Booking Works */}
      <section style={{ maxWidth: 1180, margin: '0 auto', padding: '48px 20px' }}>
        <h2 style={{ fontSize: 24, fontWeight: 900, color: '#0f172a', marginBottom: 22, textAlign: 'center' }}>
          Book Any Doctor Link or Clinic QR — Even Without the App
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 18 }}>
          {[
            {
              step: '1',
              title: 'Scan QR or Open Shared Profile Link',
              desc: 'Whether shared on WhatsApp, scanned at a clinic reception, or found directly on Google, the doctor page opens instantly in your browser.',
            },
            {
              step: '2',
              title: 'Pick Clinic, Date & Queue Slot',
              desc: 'See multi-clinic schedules, transparent fees (Pay at Clinic, ₹99 Advance, or Full Consult), and real-time open tokens.',
            },
            {
              step: '3',
              title: '1-Step Mobile OTP & Track Live Queue',
              desc: 'Sign in or register in seconds using OTP, get your confirmed token #, and track your turn in real time.',
            },
          ].map((item) => (
            <div key={item.step} style={{ background: '#f8fafc', borderRadius: 18, border: '1px solid #e2e8f0', padding: 22 }}>
              <div style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: '#1a6bcc',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                marginBottom: 12,
              }}>
                {item.step}
              </div>
              <h3 style={{ fontSize: 16.5, fontWeight: 800, color: '#0f172a', marginBottom: 6 }}>{item.title}</h3>
              <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.55 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer — Preserves Legal, Content & Contact Links */}
      <footer style={{ background: '#f8fafc', borderTop: '1px solid #e2e8f0', padding: '40px 20px 28px' }}>
        <div style={{
          maxWidth: 1180,
          margin: '0 auto 28px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 24,
        }}>
          <div>
            <div style={{ fontWeight: 900, fontSize: 17, color: '#0f172a', marginBottom: 8 }}>FlashMed</div>
            <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.6 }}>
              Verified clinic &amp; doctor appointment scheduling with live OPD queue visibility.
            </p>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#1a6bcc', textTransform: 'uppercase', marginBottom: 10 }}>
              Patient Portal
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
              <Link href="/doctors" style={{ color: '#475569', textDecoration: 'none' }}>Find Doctors</Link>
              <Link href="/search" style={{ color: '#475569', textDecoration: 'none' }}>Search Specialists</Link>
              <Link href="/appointments" style={{ color: '#475569', textDecoration: 'none' }}>My Appointments</Link>
              <Link href="/login" style={{ color: '#475569', textDecoration: 'none' }}>Sign In / Register</Link>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#1a6bcc', textTransform: 'uppercase', marginBottom: 10 }}>
              Resources &amp; Legal
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
              <Link href="/articles" style={{ color: '#475569', textDecoration: 'none' }}>Health Articles</Link>
              <Link href="/vlogs" style={{ color: '#475569', textDecoration: 'none' }}>Doctor Vlogs</Link>
              <Link href="/faqs" style={{ color: '#475569', textDecoration: 'none' }}>FAQs</Link>
              <Link href="/privacy-policy" style={{ color: '#475569', textDecoration: 'none' }}>Privacy Policy</Link>
              <Link href="/terms-and-conditions" style={{ color: '#475569', textDecoration: 'none' }}>Terms &amp; Conditions</Link>
              <Link href="/refund-policy" style={{ color: '#475569', textDecoration: 'none' }}>Refund Policy</Link>
              <Link href="/delete-account" style={{ color: '#475569', textDecoration: 'none' }}>Account Deletion</Link>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#1a6bcc', textTransform: 'uppercase', marginBottom: 10 }}>
              Connect
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
              <a href="mailto:contact@flashmed.in" style={{ color: '#475569', textDecoration: 'none' }}>contact@flashmed.in</a>
              <a href="https://www.instagram.com/_flashmed" target="_blank" rel="noopener noreferrer" style={{ color: '#475569', textDecoration: 'none' }}>Instagram</a>
              <a href="https://youtube.com/@flashmed-112" target="_blank" rel="noopener noreferrer" style={{ color: '#475569', textDecoration: 'none' }}>YouTube</a>
            </div>
          </div>
        </div>

        <div style={{ maxWidth: 1180, margin: '0 auto', paddingTop: 18, borderTop: '1px solid #e2e8f0', fontSize: 13, color: '#64748b' }}>
          © 2025–2026 FlashMed · Verified Doctor Appointments &amp; OPD Queue Platform
        </div>
      </footer>

      <style jsx>{`
        @media (max-width: 720px) {
          .hide-mobile {
            display: none;
          }
        }
      `}</style>
    </div>
  );
}
