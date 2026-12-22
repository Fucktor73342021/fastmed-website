import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { fetchAllDoctorsSSR, fetchClinicProfileSSR } from '@/lib/doctorServer';
import { getDoctorFeeInfo } from '@/lib/doctorTypes';

export const revalidate = 120;

interface Props {
  params: Promise<{ uid: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { uid } = await params;
  const clinic = await fetchClinicProfileSSR(uid, 120);
  const clinicName = clinic?.name || clinic?.clinicName || 'Clinic';
  return {
    title: `${clinicName} — Book Doctors Online`,
    description: `Browse doctors and book OPD appointments at ${clinicName} online on FlashMed.`,
    robots: { index: true, follow: true },
  };
}

export default async function ClinicWebProfilePage({ params }: Props) {
  const { uid } = await params;

  if (!uid || !/^[a-zA-Z0-9_\-]{1,128}$/.test(uid)) {
    redirect('/doctors');
  }

  const [clinic, allDoctors] = await Promise.all([
    fetchClinicProfileSSR(uid, 120),
    fetchAllDoctorsSSR(120),
  ]);

  const clinicDoctors = allDoctors.filter((d) => d.facilityUid === uid);
  const clinicName = clinic?.name || clinic?.clinicName || clinicDoctors[0]?.clinicName || 'Partner Clinic';
  const clinicAddress = [clinic?.address, clinic?.locality, clinic?.city || clinic?.district, clinic?.state]
    .filter(Boolean)
    .join(', ');

  const androidIntent = `intent://flashmed.in/c/${uid}#Intent;scheme=https;package=in.flashmed.app;S.browser_fallback_url=${encodeURIComponent(`https://flashmed.in/c/${uid}`)};end`;

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', color: '#0f172a', fontFamily: 'var(--font-sans, Inter, sans-serif)' }}>
      <header style={{ background: '#fff', borderBottom: '1px solid #e2e8f0', padding: '14px 20px' }}>
        <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link href="/" style={{ fontWeight: 900, fontSize: 18, color: '#1a6bcc', textDecoration: 'none' }}>FlashMed</Link>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <a href={androidIntent} style={{ fontSize: 13, fontWeight: 700, color: '#1a6bcc', textDecoration: 'none' }}>
              Open in App ↗
            </a>
            <Link href="/doctors" style={{ fontSize: 13, fontWeight: 700, color: '#475569', textDecoration: 'none' }}>
              All Doctors
            </Link>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 960, margin: '0 auto', padding: '28px 20px 56px' }}>
        <div style={{ background: '#fff', borderRadius: 20, border: '1px solid #e2e8f0', padding: 24, marginBottom: 24 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#1a6bcc', marginBottom: 6 }}>VERIFIED CLINIC ON FLASHMED</div>
          <h1 style={{ fontSize: 26, fontWeight: 900, margin: '0 0 8px' }}>🏥 {clinicName}</h1>
          {clinicAddress && <p style={{ fontSize: 14, color: '#475569', margin: 0 }}>{clinicAddress}</p>}
        </div>

        <h2 style={{ fontSize: 19, fontWeight: 900, marginBottom: 14 }}>
          Doctors Available at This Clinic ({clinicDoctors.length})
        </h2>

        {clinicDoctors.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 28, textAlign: 'center' }}>
            <p style={{ color: '#64748b', marginBottom: 16 }}>No active doctor schedules listed under this clinic right now.</p>
            <Link
              href="/doctors"
              style={{
                display: 'inline-block',
                padding: '10px 18px',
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {clinicDoctors.map((doc) => {
              const fee = getDoctorFeeInfo(doc);
              return (
                <Link
                  key={doc.id}
                  href={`/doctors/${encodeURIComponent(doc.id)}`}
                  style={{
                    background: '#fff',
                    borderRadius: 16,
                    border: '1px solid #e2e8f0',
                    padding: 18,
                    textDecoration: 'none',
                    color: '#0f172a',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 16.5, fontWeight: 900 }}>{doc.name}</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#1a6bcc', marginTop: 3 }}>
                      {doc.specialty || 'General Physician'}
                    </div>
                    {doc.qualifications && (
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>{doc.qualifications}</div>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
                    <span style={{ fontSize: 12, fontWeight: 800, color: fee.badgeColor }}>{fee.badge}</span>
                    <span style={{ fontSize: 13, fontWeight: 800, color: '#1a6bcc' }}>Book Slot →</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
