import type { Metadata, Viewport } from 'next';
import { Inter, Outfit } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import GlobalAndroidAppButton from '@/components/GlobalAndroidAppButton';
import { safeJsonLd } from '@/lib/doctorTypes';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
  preload: true,
});

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
  preload: true,
});

const APP_URL = 'https://flashmed.in';

export const viewport: Viewport = {
  themeColor: '#1a6bcc',
  colorScheme: 'light dark',
  width: 'device-width',
  initialScale: 1,
  minimumScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: 'FlashMed — Find Doctors & Book OPD Appointments Online',
    template: '%s | FlashMed',
  },
  description:
    'Search verified doctors by name, specialty, clinic, city, or Doctor ID. Check real-time OPD queue slots, book confirmed appointments online, and track live chamber tokens on FlashMed.',
  keywords: [
    'FlashMed',
    'book doctor appointment online',
    'find doctor near me',
    'OPD token booking',
    'clinic appointment',
    'doctor booking India',
    'specialist consultation',
  ],
  authors: [{ name: 'FlashMed', url: APP_URL }],
  creator: 'FlashMed',
  publisher: 'FlashMed',
  applicationName: 'FlashMed',
  category: 'Healthcare',
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: APP_URL,
    siteName: 'FlashMed',
    title: 'FlashMed — Find Verified Doctors & Book OPD Appointments',
    description:
      'Instant web & Android doctor appointment booking with live OPD queue tracking across verified clinics.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'FlashMed — Doctor Appointments' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FlashMed — Book Doctor Appointments Online',
    description: 'Search verified specialists, check open OPD slots, and book confirmed clinic tokens online.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any', type: 'image/x-icon' },
      { url: '/icons/icon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: '/favicon.ico',
    other: [{ rel: 'icon', url: '/bgless_logo.png', type: 'image/png' }],
  },
  manifest: '/manifest.webmanifest',
};

const orgJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'MedicalOrganization',
      name: 'FlashMed',
      url: APP_URL,
      logo: `${APP_URL}/bgless_logo.png`,
      sameAs: [
        'https://www.instagram.com/_flashmed',
        'https://youtube.com/@flashmed-112',
      ],
    },
    {
      '@type': 'WebSite',
      name: 'FlashMed Doctor Appointments',
      url: APP_URL,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${APP_URL}/doctors?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable}`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://api.flashmed.in" />
        <link rel="dns-prefetch" href="https://firestore.googleapis.com" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(orgJsonLd) }}
        />
      </head>
      <body>
        <ThemeProvider>
          <AuthProvider>
            {children}
            <GlobalAndroidAppButton />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
