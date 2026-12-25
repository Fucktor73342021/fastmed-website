import React from 'react';
import Link from 'next/link';
import {
  getDoctorFeeInfo,
  getDoctorInitials,
  safeJsonLd,
  type DoctorSummary,
} from '@/lib/doctorTypes';
import {
  FLASHMED_ANDROID_APP_URL,
  type CityEntry,
  type SpecialtyEntry,
} from '@/lib/doctorTaxonomy';

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface DoctorSeoHubViewProps {
  canonicalUrl: string;
  h1: string;
  subtitle: string;
  badgeText: string;
  breadcrumbs: BreadcrumbItem[];
  doctors: DoctorSummary[];
  relatedLinksTitle?: string;
  relatedLinks?: { label: string; href: string; count?: number }[];
  secondaryLinksTitle?: string;
  secondaryLinks?: { label: string; href: string; count?: number }[];
  cityChips?: CityEntry[];
  specialtyChips?: SpecialtyEntry[];
  faqs: { question: string; answer: string }[];
}

export default function DoctorSeoHubView({
  canonicalUrl,
  h1,
  subtitle,
  badgeText,
  breadcrumbs,
  doctors,
  relatedLinksTitle,
  relatedLinks = [],
  secondaryLinksTitle,
  secondaryLinks = [],
  faqs,
}: DoctorSeoHubViewProps) {
  const schemaGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'MedicalWebPage',
        name: h1,
        description: subtitle,
        url: canonicalUrl,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbs.map((b, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: b.label,
          ...(b.href ? { item: `https://flashmed.in${b.href}` } : { item: canonicalUrl }),
        })),
      },
      {
        '@type': 'ItemList',
        name: h1,
        url: canonicalUrl,
        numberOfItems: doctors.length,
        itemListElement: doctors.slice(0, 60).map((d, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'Physician',
            name: d.name,
            url: `https://flashmed.in/doctors/${encodeURIComponent(d.id)}`,
            medicalSpecialty: d.specialty || 'General Physician',
            ...(d.qualifications ? { hasCredential: d.qualifications } : {}),
            ...(d.clinicName || d.facilityName
              ? {
                  worksFor: {
                    '@type': 'MedicalClinic',
                    name: d.clinicName || d.facilityName,
                    ...(d.facilityAddress ? { address: d.facilityAddress } : {}),
                  },
                }
              : {}),
            ...(d.consultationFee && Number(d.consultationFee) > 0
              ? {
                  makesOffer: {
                    '@type': 'Offer',
                    price: String(Math.round(Number(d.consultationFee))),
                    priceCurrency: 'INR',
                  },
                }
              : {}),
          },
        })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.answer,
          },
        })),
      },
    ],
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', color: '#0f172a', fontFamily: 'var(--font-sans, Inter, sans-serif)' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(schemaGraph) }}
      />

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
          flexWrap: 'wrap',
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
            <Link href="/doctors" style={{ fontSize: 13.5, fontWeight: 700, color: '#475569', textDecoration: 'none' }}>
              All Doctors
            </Link>
            <a
              href={FLASHMED_ANDROID_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '7px 13px',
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
              href="/login"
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
              Sign In / OTP
            </Link>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1180, margin: '0 auto', padding: '24px 20px 80px' }}>
        <nav aria-label="Breadcrumb" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 12.5, color: '#64748b', marginBottom: 16 }}>
          {breadcrumbs.map((b, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <span>/</span>}
              {b.href ? (
                <Link href={b.href} style={{ color: '#64748b', textDecoration: 'none' }}>{b.label}</Link>
              ) : (
                <span style={{ color: '#0f172a', fontWeight: 700 }}>{b.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>

        <section style={{
          background: 'linear-gradient(135deg, #eff6ff 0%, #ffffff 70%, #f0fdf4 100%)',
          border: '1px solid #dbeafe',
          borderRadius: 20,
          padding: '24px 22px',
          marginBottom: 24,
        }}>
          <div style={{
            display: 'inline-block',
            padding: '4px 10px',
            borderRadius: 999,
            background: '#dbeafe',
            color: '#1d4ed8',
            fontSize: 11.5,
            fontWeight: 800,
            marginBottom: 10,
          }}>
            {badgeText}
          </div>
          <h1 style={{ fontSize: 'clamp(22px, 3.6vw, 34px)', fontWeight: 900, color: '#0f172a', margin: '0 0 8px' }}>
            {h1}
          </h1>
          <p style={{ fontSize: 14.5, color: '#475569', lineHeight: 1.6, maxWidth: 820, margin: '0 0 14px' }}>
            {subtitle}
          </p>
          <div
            aria-label="Direct Booking Channels on FlashMed"
            style={{
              background: 'rgba(255,255,255,0.88)',
              border: '1px solid #bfdbfe',
              borderRadius: 14,
              padding: '12px 14px',
              fontSize: 13,
              color: '#1e293b',
              lineHeight: 1.55,
            }}
          >
            <strong>How to Book Online with Confirmed OPD Slots:</strong> Select{' '}
            {doctors.length === 1
              ? 'this verified doctor'
              : `any of the ${doctors.length} verified doctors`}{' '}
            listed below to check live 14-day chamber dates and confirm an instant OPD token without calling clinic reception — via{' '}
            <strong style={{ color: '#0f172a' }}>FlashMed Web</strong> or the{' '}
            <a
              href={FLASHMED_ANDROID_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#1a6bcc', fontWeight: 800, textDecoration: 'underline' }}
            >
              FlashMed Android App
            </a>
            .
          </div>
        </section>

        {/* Cross-linking pills (specialties or cities) */}
        {relatedLinks.length > 0 && (
          <section style={{ marginBottom: 24 }}>
            {relatedLinksTitle && (
              <h2 style={{ fontSize: 15, fontWeight: 800, color: '#334155', marginBottom: 10 }}>
                {relatedLinksTitle}
              </h2>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {relatedLinks.map((lnk) => (
                <Link
                  key={lnk.href}
                  href={lnk.href}
                  style={{
                    padding: '7px 13px',
                    borderRadius: 999,
                    background: '#fff',
                    border: '1px solid #cbd5e1',
                    color: '#0f172a',
                    fontSize: 12.5,
                    fontWeight: 700,
                    textDecoration: 'none',
                  }}
                >
                  {lnk.label}{lnk.count != null ? ` (${lnk.count})` : ''}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Doctor Cards Grid (100% SSR HTML for Googlebot) */}
        {doctors.length === 0 ? (
          <div style={{
            background: '#fff',
            borderRadius: 18,
            border: '1px solid #e2e8f0',
            padding: '44px 24px',
            textAlign: 'center',
            marginBottom: 28,
          }}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 8 }}>
              No exact specialty match listed yet in this area
            </h2>
            <p style={{ fontSize: 14, color: '#64748b', marginBottom: 18 }}>
              Browse all verified doctors across nearby clinics or search by specialty on FlashMed.
            </p>
            <Link
              href="/doctors"
              style={{
                display: 'inline-block',
                padding: '11px 20px',
                borderRadius: 10,
                background: '#1a6bcc',
                color: '#fff',
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              Browse All Doctors →
            </Link>
          </div>
        ) : (
          <section style={{ marginBottom: 32 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 16 }}>
              {doctors.map((doc) => {
                const fee = getDoctorFeeInfo(doc);
                const clinicName = doc.clinicName || doc.facilityName || 'Verified Clinic';
                const addr = doc.facilityAddress || doc.address || '';
                const docHref = `/doctors/${encodeURIComponent(doc.id)}`;
                return (
                  <article
                    key={doc.id}
                    style={{
                      background: '#fff',
                      borderRadius: 18,
                      border: '1px solid #e2e8f0',
                      padding: 18,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 12,
                      boxShadow: '0 4px 16px rgba(15,23,42,0.04)',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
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
                        <div style={{ minWidth: 0 }}>
                          <h3 style={{ fontSize: 16.5, fontWeight: 900, color: '#0f172a', margin: 0 }}>
                            <Link href={docHref} style={{ color: 'inherit', textDecoration: 'none' }}>
                              {doc.name}
                            </Link>
                          </h3>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#1a6bcc', marginTop: 2 }}>
                            {doc.specialty || 'General Physician'}
                            {doc.experience ? ` · ${doc.experience}+ yrs` : ''}
                          </div>
                          {doc.qualifications && (
                            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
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
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>🏥 {clinicName}</div>
                        {addr && <div style={{ color: '#64748b', marginTop: 3, lineHeight: 1.4 }}>{addr}</div>}
                        <div style={{ marginTop: 6, fontWeight: 700, color: fee.badgeColor }}>{fee.badge}</div>
                      </div>
                    </div>

                    <Link
                      href={docHref}
                      style={{
                        display: 'block',
                        textAlign: 'center',
                        padding: '10px 14px',
                        borderRadius: 10,
                        background: '#1a6bcc',
                        color: '#fff',
                        fontSize: 13.5,
                        fontWeight: 800,
                        textDecoration: 'none',
                      }}
                    >
                      Check OPD Slots &amp; Book →
                    </Link>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {secondaryLinks.length > 0 && (
          <section style={{ marginBottom: 32 }}>
            {secondaryLinksTitle && (
              <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', marginBottom: 10 }}>
                {secondaryLinksTitle}
              </h2>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {secondaryLinks.map((lnk) => (
                <Link
                  key={lnk.href}
                  href={lnk.href}
                  style={{
                    padding: '7px 13px',
                    borderRadius: 10,
                    background: '#fff',
                    border: '1px solid #e2e8f0',
                    color: '#334155',
                    fontSize: 12.5,
                    fontWeight: 700,
                    textDecoration: 'none',
                  }}
                >
                  {lnk.label}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Structured FAQs */}
        <section style={{
          background: '#fff',
          borderRadius: 18,
          border: '1px solid #e2e8f0',
          padding: 22,
        }}>
          <h2 style={{ fontSize: 18, fontWeight: 900, color: '#0f172a', marginBottom: 14 }}>
            Frequently Asked Questions
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {faqs.map((faq, idx) => (
              <div key={idx} style={{ paddingBottom: 12, borderBottom: idx < faqs.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                <h3 style={{ fontSize: 14.5, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>{faq.question}</h3>
                <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.55, margin: 0 }}>{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
