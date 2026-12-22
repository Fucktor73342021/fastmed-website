import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/doctors',
          '/doctors/',
          '/search',
          '/articles',
          '/articles/',
          '/vlogs',
          '/faqs',
          '/privacy-policy',
          '/terms-and-conditions',
          '/refund-policy',
          '/rider-privacy-policy',
          '/delete-account',
          '/.well-known/assetlinks.json',
        ],
        disallow: [
          '/api/',
          '/home',
          '/appointments',
          '/orders',
          '/doctor',
          '/blood-sos',
          '/profile',
          '/wallet',
          '/referral',
          '/subscription',
          '/notifications',
          '/login',
          '/register',
          '/forgot-password',
        ],
      },
    ],
    sitemap: 'https://flashmed.in/sitemap.xml',
  };
}
