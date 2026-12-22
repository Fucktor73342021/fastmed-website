'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { db } from '../../lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { FLASHMED_ANDROID_APP_URL } from '@/lib/doctorTaxonomy';

const NAV_ITEMS = [
  { href: '/doctor', label: 'Find Doctors', icon: '🩺' },
  { href: '/appointments', label: 'Appointments', icon: '📋' },
  { href: '/notifications', label: 'Updates', icon: '🔔' },
  { href: '/profile', label: 'Profile', icon: '👤' },
];

const BOTTOM_NAV = [
  { href: '/doctor', label: 'Doctors', icon: '🩺' },
  { href: '/appointments', label: 'Bookings', icon: '📋' },
  { href: '/notifications', label: 'Updates', icon: '🔔' },
  { href: '/profile', label: 'Profile', icon: '👤' },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [unreadNotifs, setUnreadNotifs] = useState(0);

  useEffect(() => {
    if (!user?.uid || !db) return;
    let unsub: (() => void) | null = null;
    try {
      const q = query(
        collection(db, 'notifications'),
        where('userId', '==', user.uid),
        where('read', '==', false),
      );
      unsub = onSnapshot(q, (snap) => setUnreadNotifs(snap.size), () => {});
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
  }, [user?.uid]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQ.trim();
    if (q) router.push(`/doctors?q=${encodeURIComponent(q)}`);
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="sidebar" aria-label="Primary Navigation">
        <div className="sidebar-logo">
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <Image src="/bgless_logo.png" alt="FlashMed" width={36} height={36} style={{ objectFit: 'contain' }} />
            <div>
              <span className="sidebar-logo-text">FlashMed</span>
              <span className="sidebar-tagline">Doctor Appointments</span>
            </div>
          </Link>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href ||
              pathname.startsWith(item.href + '/') ||
              (item.href === '/appointments' && pathname.startsWith('/orders'));
            return (
              <Link key={item.href} href={item.href} className={`nav-item ${active ? 'active' : ''}`}>
                <span className="nav-icon">{item.icon}</span>
                <span>{item.label}</span>
                {item.href === '/notifications' && unreadNotifs > 0 && (
                  <span style={{
                    marginLeft: 'auto',
                    background: 'var(--color-error)',
                    color: 'white',
                    borderRadius: 10,
                    fontSize: 10,
                    fontWeight: 700,
                    padding: '2px 6px',
                  }}>
                    {unreadNotifs}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #1a6bcc, #0077b6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontWeight: 800,
              fontSize: 14,
              flexShrink: 0,
            }}>
              {(user?.name || 'P')[0].toUpperCase()}
            </div>
            <div style={{ overflow: 'hidden', flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--color-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name || 'Patient'}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--color-text-muted)' }}>
                {user?.phone || ''}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={toggleTheme} className="btn btn-ghost btn-sm" style={{ flex: 1, fontSize: 12 }} title="Toggle dark/light mode">
              {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
            </button>
            <button onClick={() => void handleLogout()} className="btn btn-ghost btn-sm" style={{ flex: 1, fontSize: 12, color: 'var(--color-error)' }}>
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'var(--color-overlay)', zIndex: 150 }}
        >
          <aside
            className="sidebar"
            style={{ display: 'flex', position: 'relative', zIndex: 151, height: '100%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sidebar-logo" style={{ justifyContent: 'space-between' }}>
              <span className="sidebar-logo-text">FlashMed</span>
              <button onClick={() => setSidebarOpen(false)} className="modal-close">✕</button>
            </div>
            <nav className="sidebar-nav">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`nav-item ${pathname === item.href ? 'active' : ''}`}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>
            <div className="sidebar-footer">
              <button onClick={() => void handleLogout()} className="btn btn-danger btn-sm w-full">
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="main-content">
        <header className="top-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
            <button
              onClick={() => setSidebarOpen(true)}
              className="btn-icon"
              aria-label="Open menu"
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 10,
                width: 38,
                height: 38,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                fontSize: 18,
              }}
            >
              ☰
            </button>

            <form onSubmit={handleSearch} className="header-search" style={{ flex: 1, maxWidth: 420 }}>
              <div className="input-with-icon">
                <span className="input-icon">🔍</span>
                <input
                  type="search"
                  className="input"
                  placeholder="Search doctors, specialties, clinics..."
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  style={{ height: 38, fontSize: 13.5 }}
                />
              </div>
            </form>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <a
              href={FLASHMED_ANDROID_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                fontSize: 12,
                fontWeight: 800,
                color: '#fff',
                background: '#0f172a',
                padding: '6px 12px',
                borderRadius: 20,
                textDecoration: 'none',
              }}
            >
              Get App
            </a>
            <Link
              href="/doctors"
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                color: '#1a6bcc',
                background: 'rgba(26,107,204,0.08)',
                padding: '6px 12px',
                borderRadius: 20,
                textDecoration: 'none',
              }}
            >
              Directory ↗
            </Link>
            <button
              onClick={toggleTheme}
              style={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 10,
                width: 36,
                height: 36,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 15,
              }}
              title="Switch Theme"
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
          </div>
        </header>

        <main style={{ flex: 1 }}>{children}</main>
      </div>

      {/* Bottom Mobile Navigation */}
      <nav className="bottom-nav" aria-label="Bottom Navigation">
        {BOTTOM_NAV.map((item) => {
          const active =
            pathname === item.href ||
            (item.href === '/appointments' && pathname.startsWith('/orders'));
          return (
            <Link key={item.href} href={item.href} className={`bottom-nav-item ${active ? 'active' : ''}`}>
              <span style={{ fontSize: 20 }}>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
