import type { MetadataRoute } from 'next';
import { BACKEND } from '@/lib/proxy';
import { fetchAllDoctorsSSR } from '@/lib/doctorServer';
import { buildDoctorTaxonomy } from '@/lib/doctorTaxonomy';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://flashmed.in';
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/doctors`, lastModified: now, changeFrequency: 'hourly', priority: 0.95 },
    { url: `${baseUrl}/search`, lastModified: now, changeFrequency: 'daily', priority: 0.85 },
    { url: `${baseUrl}/articles`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/vlogs`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${baseUrl}/faqs`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/privacy-policy`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/terms-and-conditions`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/refund-policy`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
  ];

  // Fetch all active doctors and generate rich programmatic city, specialty & profile URLs
  const doctors = await fetchAllDoctorsSSR(3600);
  const taxonomy = buildDoctorTaxonomy(doctors);

  const specialtyRoutes: MetadataRoute.Sitemap = taxonomy.specialties.map((s) => ({
    url: `${baseUrl}/doctors/specialty/${encodeURIComponent(s.slug)}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.88,
  }));

  const cityRoutes: MetadataRoute.Sitemap = taxonomy.cities.map((c) => ({
    url: `${baseUrl}/doctors/in/${encodeURIComponent(c.slug)}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  const citySpecialtyRoutes: MetadataRoute.Sitemap = taxonomy.citySpecialtyPairs.map((pair) => ({
    url: `${baseUrl}/doctors/in/${encodeURIComponent(pair.citySlug)}/${encodeURIComponent(pair.specialtySlug)}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.92,
  }));

  const doctorRoutes: MetadataRoute.Sitemap = doctors.map((d) => ({
    url: `${baseUrl}/doctors/${encodeURIComponent(d.id)}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  // Dynamic Articles
  let articleRoutes: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${BACKEND}/api/marketing/articles?limit=50`, { next: { revalidate: 3600 } });
    if (res.ok) {
      const json = await res.json().catch(() => null);
      const list = Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json?.articles)
          ? json.articles
          : [];
      articleRoutes = list
        .filter((a: { slug?: string; id?: string }) => Boolean(a?.slug || a?.id))
        .map((a: { slug?: string; id?: string; updatedAt?: string; publishedAt?: string }) => ({
          url: `${baseUrl}/articles/${encodeURIComponent(a.slug || a.id || '')}`,
          lastModified: a.updatedAt ? new Date(a.updatedAt) : a.publishedAt ? new Date(a.publishedAt) : now,
          changeFrequency: 'weekly' as const,
          priority: 0.65,
        }));
    }
  } catch {
    // non-fatal
  }

  return [
    ...staticRoutes,
    ...citySpecialtyRoutes,
    ...cityRoutes,
    ...specialtyRoutes,
    ...doctorRoutes,
    ...articleRoutes,
  ];
}
