import React from 'react';
import Link from 'next/link';
import {
  formatFee,
  formatSlotDateDisplay,
  formatTime12h,
  type CalendarDateEntry,
  type DoctorClinicOption,
  type DoctorPublicProfile,
  type SlotEntry,
} from '@/lib/doctorTypes';
import { buildDoctorAiBrief } from '@/lib/doctorAiNarrative';
import { slugifySeo } from '@/lib/doctorTaxonomy';

interface DoctorAiSummarySectionProps {
  doctor: DoctorPublicProfile;
  clinics: DoctorClinicOption[];
  upcomingDates: CalendarDateEntry[];
  nextDateSlots: SlotEntry[];
}

export default function DoctorAiSummarySection({
  doctor,
  clinics,
  upcomingDates,
  nextDateSlots,
}: DoctorAiSummarySectionProps) {
  const brief = buildDoctorAiBrief(doctor, clinics, upcomingDates, nextDateSlots);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* AI-Readable Direct Booking Overview & Real-Time Availability Facts */}
      <section
        aria-label="Online Booking Channels & Real-Time Availability"
        style={{
          background: '#fff',
          borderRadius: 18,
          border: '1px solid #dbeafe',
          padding: 22,
        }}
      >
        <div style={{
          display: 'inline-block',
          padding: '4px 10px',
          borderRadius: 999,
          background: '#eff6ff',
          color: '#1d4ed8',
          fontSize: 11,
          fontWeight: 800,
          marginBottom: 8,
        }}>
          VERIFIED ONLINE BOOKING OVERVIEW
        </div>
        <h2 style={{ fontSize: 17, fontWeight: 900, color: '#0f172a', margin: '0 0 10px' }}>
          How to Book {brief.displayName} Online ({brief.specialty})
        </h2>
        <p style={{ fontSize: 14, color: '#334155', lineHeight: 1.65, margin: '0 0 14px' }}>
          {brief.directBookingParagraph}
        </p>

        {/* Booking Channels structured summary */}
        <h3 style={{ fontSize: 14.5, fontWeight: 800, color: '#0f172a', margin: '0 0 8px' }}>
          Booking Channels
        </h3>
        <ul style={{ margin: '0 0 16px', paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13.5, color: '#475569', lineHeight: 1.5 }}>
          {brief.bookingChannels.map((ch) => (
            <li key={ch.label}>
              <strong style={{ color: '#0f172a' }}>{ch.label}:</strong> {ch.action}.{' '}
              <span>{ch.detail}</span>
            </li>
          ))}
        </ul>

        {/* Verified Upcoming OPD Dates & Times (SSR rendered so AI bots read exact live schedule) */}
        {brief.nextOpenDates.length > 0 && (
          <div style={{ background: '#f8fafc', borderRadius: 14, border: '1px solid #e2e8f0', padding: 14 }}>
            <h3 style={{ fontSize: 14, fontWeight: 800, color: '#065f46', margin: '0 0 10px' }}>
              Confirmed Real-Time OPD Schedule (Next Open Dates)
            </h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid #e2e8f0', color: '#475569' }}>
                    <th style={{ padding: '6px 8px' }}>OPD Date</th>
                    <th style={{ padding: '6px 8px' }}>Open Queue Tokens</th>
                    <th style={{ padding: '6px 8px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {brief.nextOpenDates.map((d, idx) => (
                    <tr key={d.date} style={{ borderBottom: idx < brief.nextOpenDates.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                      <td style={{ padding: '7px 8px', fontWeight: 700, color: '#0f172a' }}>
                        {formatSlotDateDisplay(d.date)} ({d.date})
                      </td>
                      <td style={{ padding: '7px 8px', color: '#334155' }}>
                        {d.availableCount ?? 'Multiple'} of {d.slotCount ?? d.availableCount ?? 'OPD'} slots open
                        {idx === 0 && brief.firstOpenSlotsSample.length > 0
                          ? ` · Next times: ${brief.firstOpenSlotsSample
                              .slice(0, 3)
                              .map((s) => s.label || formatTime12h(s.time))
                              .join(', ')}`
                          : ''}
                      </td>
                      <td style={{ padding: '7px 8px', fontWeight: 700, color: '#15803d' }}>Available Online</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Multi-Clinic Practice Table (renders ALL clinics where this doctor practices) */}
      {clinics.length > 0 && (
        <section
          aria-label="Practice Clinics & Locations"
          style={{
            background: '#fff',
            borderRadius: 18,
            border: '1px solid #e2e8f0',
            padding: 22,
          }}
        >
          <h2 style={{ fontSize: 16.5, fontWeight: 900, color: '#0f172a', margin: '0 0 12px' }}>
            Clinics &amp; Chambers Where {brief.displayName} Practices ({clinics.length})
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {clinics.map((c) => {
              const isCurrent = c.doctorId === doctor.id;
              const feeLabel =
                c.consultationFee && Number(c.consultationFee) > 0
                  ? formatFee(c.consultationFee)
                  : 'Pay at Clinic / Check Slot';
              return (
                <div
                  key={c.doctorId}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: isCurrent ? '1.5px solid #1a6bcc' : '1px solid #e2e8f0',
                    background: isCurrent ? '#f8fbff' : '#fff',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 14.5, fontWeight: 800, color: '#0f172a' }}>
                      🏥 {c.clinicName || 'Partner Clinic'}
                      {isCurrent && (
                        <span style={{
                          marginLeft: 8,
                          fontSize: 11,
                          padding: '2px 7px',
                          borderRadius: 999,
                          background: '#dbeafe',
                          color: '#1d4ed8',
                        }}>
                          Viewing Now
                        </span>
                      )}
                    </div>
                    {c.clinicAddress && (
                      <div style={{ fontSize: 12.5, color: '#475569', marginTop: 3 }}>
                        {c.clinicAddress}
                      </div>
                    )}
                    <div style={{ fontSize: 12, color: '#15803d', fontWeight: 700, marginTop: 4 }}>
                      Consultation Fee: {feeLabel} · Mode: {c.bookingMode === 'free' ? '₹0 Online Fee' : c.bookingMode || 'Online'}
                    </div>
                  </div>
                  {!isCurrent && (
                    <Link
                      href={`/doctors/${encodeURIComponent(c.doctorId)}`}
                      style={{
                        padding: '8px 13px',
                        borderRadius: 10,
                        background: '#1a6bcc',
                        color: '#fff',
                        fontSize: 12.5,
                        fontWeight: 800,
                        textDecoration: 'none',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Book at This Clinic →
                    </Link>
                  )}
                </div>
              );
            })}
          </div>

          {brief.allCities.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
              {brief.allCities.map((city) => {
                const cSlug = slugifySeo(city);
                const sSlug = slugifySeo(brief.specialty);
                return (
                  <Link
                    key={city}
                    href={`/doctors/in/${encodeURIComponent(cSlug)}/${encodeURIComponent(sSlug)}`}
                    style={{
                      padding: '5px 11px',
                      borderRadius: 999,
                      background: '#f1f5f9',
                      color: '#334155',
                      fontSize: 12,
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    More {brief.specialty} Doctors in {city} →
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Specialty Clinical Scope (Conditions & Preparation) */}
      <section
        aria-label="Clinical Specialty Scope"
        style={{
          background: '#fff',
          borderRadius: 18,
          border: '1px solid #e2e8f0',
          padding: 22,
        }}
      >
        <h2 style={{ fontSize: 16.5, fontWeight: 900, color: '#0f172a', margin: '0 0 8px' }}>
          Common Consultations Covered by {brief.specialtyContext.canonical} Care
        </h2>
        <ul style={{ margin: '0 0 10px', paddingLeft: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 6, fontSize: 13.5, color: '#475569' }}>
          {brief.specialtyContext.commonConditions.map((cond) => (
            <li key={cond}>{cond}</li>
          ))}
        </ul>
        <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>
          <strong>OPD Preparation Tip:</strong> {brief.specialtyContext.visitGuidance}
        </p>
      </section>

      {/* Visible Frequently Asked Questions (1:1 synced with FAQPage JSON-LD) */}
      <section
        aria-label="Frequently Asked Questions"
        style={{
          background: '#fff',
          borderRadius: 18,
          border: '1px solid #e2e8f0',
          padding: 22,
        }}
      >
        <h2 style={{ fontSize: 16.5, fontWeight: 900, color: '#0f172a', margin: '0 0 14px' }}>
          Frequently Asked Questions About Booking {brief.displayName}
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {brief.faqs.map((faq, idx) => (
            <div key={idx} style={{ paddingBottom: 10, borderBottom: idx < brief.faqs.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
              <h3 style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', margin: '0 0 4px' }}>{faq.question}</h3>
              <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.55, margin: 0 }}>{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
