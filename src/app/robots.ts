import type { MetadataRoute } from 'next';

const PUBLIC_ALLOW = [
  '/',
  '/doctors',
  '/doctors/',
  '/d/',
  '/book/',
  '/c/',
  '/search',
  '/articles',
  '/articles/',
  '/vlogs',
  '/faqs',
  '/llms.txt',
  '/llms-full.txt',
  '/api/mcp',
  '/openapi-ai.json',
  '/.well-known/ai-plugin.json',
  '/.well-known/agent.json',
  '/sitemap.xml',
  '/privacy-policy',
  '/terms-and-conditions',
  '/refund-policy',
  '/rider-privacy-policy',
  '/delete-account',
  '/.well-known/assetlinks.json',
];

const PRIVATE_DISALLOW = [
  '/api/',
  '/ai-booking/',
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
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: 'Googlebot', allow: PUBLIC_ALLOW, disallow: PRIVATE_DISALLOW },
      { userAgent: 'Google-Extended', allow: PUBLIC_ALLOW, disallow: PRIVATE_DISALLOW },
      { userAgent: 'OAI-SearchBot', allow: PUBLIC_ALLOW, disallow: PRIVATE_DISALLOW },
      { userAgent: 'GPTBot', allow: PUBLIC_ALLOW, disallow: PRIVATE_DISALLOW },
      { userAgent: 'ChatGPT-User', allow: PUBLIC_ALLOW, disallow: PRIVATE_DISALLOW },
      { userAgent: 'PerplexityBot', allow: PUBLIC_ALLOW, disallow: PRIVATE_DISALLOW },
      { userAgent: 'ClaudeBot', allow: PUBLIC_ALLOW, disallow: PRIVATE_DISALLOW },
      { userAgent: 'Claude-Web', allow: PUBLIC_ALLOW, disallow: PRIVATE_DISALLOW },
      { userAgent: 'Applebot-Extended', allow: PUBLIC_ALLOW, disallow: PRIVATE_DISALLOW },
      { userAgent: 'Bingbot', allow: PUBLIC_ALLOW, disallow: PRIVATE_DISALLOW },
      { userAgent: '*', allow: PUBLIC_ALLOW, disallow: PRIVATE_DISALLOW },
    ],
    sitemap: 'https://flashmed.in/sitemap.xml',
    host: 'https://flashmed.in',
  };
}
