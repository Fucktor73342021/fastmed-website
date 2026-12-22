import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'FlashMed — Doctor & Clinic Appointments',
    short_name: 'FlashMed',
    description:
      'Find verified doctors, check live OPD slots, and book confirmed clinic appointments online with real-time queue tracking.',
    start_url: '/doctors',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#1a6bcc',
    orientation: 'portrait',
    icons: [
      { src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
    categories: ['health', 'medical'],
    lang: 'en-IN',
    dir: 'ltr',
  };
}
