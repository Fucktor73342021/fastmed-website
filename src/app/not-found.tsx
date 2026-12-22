import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Page Not Found',
  description: 'The requested page or doctor profile could not be found.',
};

export default function NotFound() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(155deg, #f8fafc 0%, #eff6ff 100%)',
      color: '#0f172a',
      fontFamily: 'system-ui, sans-serif',
      padding: '0 24px',
    }}>
      <div style={{ textAlign: 'center', maxWidth: 480 }}>
        <div style={{
          fontSize: 84,
          marginBottom: 8,
          fontWeight: 900,
          color: '#1a6bcc',
          lineHeight: 1,
        }}>
          404
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 900, marginBottom: 12 }}>Page not found</h1>
        <p style={{ color: '#64748b', marginBottom: 32, lineHeight: 1.6 }}>
          We couldn&apos;t find this link. Browse verified specialists and clinic schedules on FlashMed below.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link
            href="/doctors"
            style={{
              background: '#1a6bcc',
              color: 'white',
              borderRadius: 12,
              padding: '13px 24px',
              fontWeight: 800,
              fontSize: 15,
              textDecoration: 'none',
            }}
          >
            🩺 Browse Doctors
          </Link>
          <Link
            href="/"
            style={{
              background: '#fff',
              color: '#0f172a',
              border: '1px solid #cbd5e1',
              borderRadius: 12,
              padding: '13px 24px',
              fontWeight: 700,
              fontSize: 15,
              textDecoration: 'none',
            }}
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
