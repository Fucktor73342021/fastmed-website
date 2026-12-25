import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Health Articles',
  description:
    'Read verified health guides, doctor insights, OPD preparation tips, and wellness articles from the FlashMed team.',
  alternates: {
    canonical: 'https://flashmed.in/articles',
  },
  openGraph: {
    title: 'Health Articles | FlashMed',
    description: 'Latest doctor insights and wellness articles from FlashMed.',
    siteName: 'FlashMed',
    type: 'website',
    url: 'https://flashmed.in/articles',
  },
};

export const revalidate = 300;

interface Article {
  id: string;
  slug?: string;
  title: string;
  category: string;
  body: string;
  photos: string[];
  authorName: string;
  publishedAt: string;
}

async function fetchArticles(page = 1): Promise<{ data: Article[]; meta: { total: number; totalPages: number } }> {
  const serverApiUrl = (
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'https://api.flashmed.in'
  ).replace(/\/$/, '');
  try {
    const res = await fetch(`${serverApiUrl}/api/marketing/articles?page=${page}&limit=12`, {
      next: { revalidate: 300 },
      headers: {
        Accept: 'application/json',
        'User-Agent': 'FlashMed-Web/1.0 (+https://flashmed.in)',
        'X-Requested-From': 'flashmed-patient-web',
      },
    });
    if (!res.ok) {
      return { data: [], meta: { total: 0, totalPages: 0 } };
    }
    return res.json();
  } catch {
    return { data: [], meta: { total: 0, totalPages: 0 } };
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .slice(0, 180)
    .trim();
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

const CATEGORY_COLORS: Record<string, string> = {
  pharmacy: '#1a6bcc',
  doctor: '#2563eb',
  clinic: '#0ea5e9',
  diagnostics: '#7c3aed',
  lab: '#7c3aed',
  labs: '#7c3aed',
  health: '#dc2626',
  'health-tips': '#10b981',
  wellness: '#d97706',
  general: '#64748b',
};

function formatCategoryBadge(cat: string): string {
  if (cat === 'pharmacy') return 'Healthcare';
  if (cat === 'labs' || cat === 'lab') return 'Diagnostics';
  return cat || 'General';
}

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams?: Promise<{ page?: string }>;
}) {
  const sp = searchParams ? await searchParams : {};
  const page = Math.max(1, parseInt(sp?.page || '1', 10) || 1);
  const { data: articles, meta } = await fetchArticles(page);

  return (
    <div style={{ minHeight: '100vh', background: '#0a0f1a', fontFamily: "'Inter', 'Segoe UI', sans-serif" }}>
      <header style={{
        borderBottom: '1px solid rgba(255,255,255,0.07)',
        background: 'rgba(10,15,26,0.9)',
        backdropFilter: 'blur(20px)',
        position: 'sticky', top: 0, zIndex: 50,
        padding: '0 24px',
      }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, #1a6bcc, #145bb3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, color: '#fff', fontSize: 18 }}>F</div>
            <span style={{ fontWeight: 900, fontSize: 20, color: '#fff' }}>FlashMed</span>
          </Link>
          <nav style={{ display: 'flex', gap: 24 }}>
            <Link href="/doctors" style={{ color: '#94a3b8', fontSize: 14, textDecoration: 'none' }}>Doctors</Link>
            <Link href="/articles" style={{ color: '#10b981', fontWeight: 600, fontSize: 14, textDecoration: 'none' }}>Articles</Link>
            <Link href="/vlogs" style={{ color: '#94a3b8', fontSize: 14, textDecoration: 'none' }}>Vlogs</Link>
            <Link href="/faqs" style={{ color: '#94a3b8', fontSize: 14, textDecoration: 'none' }}>FAQs</Link>
          </nav>
        </div>
      </header>

      <div style={{ padding: '64px 24px 40px', textAlign: 'center', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ display: 'inline-block', background: 'rgba(16,185,129,0.1)', color: '#10b981', padding: '6px 16px', borderRadius: 100, fontSize: 13, fontWeight: 600, marginBottom: 16, border: '1px solid rgba(16,185,129,0.2)' }}>
          Health Guides
        </div>
        <h1 style={{ fontSize: 'clamp(28px, 5vw, 48px)', fontWeight: 900, color: '#fff', margin: '0 0 16px', lineHeight: 1.2 }}>
          Stay Informed, Stay Healthy
        </h1>
        <p style={{ color: '#94a3b8', fontSize: 16, maxWidth: 560, margin: '0 auto' }}>
          Doctor insights, OPD preparation guides, and preventive wellness articles from the FlashMed team.
        </p>
      </div>

      <main style={{ maxWidth: 1200, margin: '0 auto', padding: '48px 24px' }}>
        {articles.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#64748b', padding: '80px 0' }}>
            <p style={{ fontSize: 18, fontWeight: 600, color: '#94a3b8' }}>No articles published yet</p>
            <p style={{ fontSize: 14, marginTop: 8 }}>Check back soon — our team publishes new health guides daily.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 24 }}>
            {articles.map((article) => (
              <Link key={article.id} href={`/articles/${article.slug || article.id}`} style={{ textDecoration: 'none', display: 'block' }}>
                <article style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.07)',
                  borderRadius: 16,
                  overflow: 'hidden',
                  height: '100%',
                  cursor: 'pointer',
                }}>
                  {article.photos?.[0] && (
                    <div style={{ width: '100%', height: 200, overflow: 'hidden' }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={article.photos[0]} alt={article.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  )}
                  <div style={{ padding: 24 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                      <span style={{
                        background: `${CATEGORY_COLORS[article.category] || '#64748b'}20`,
                        color: CATEGORY_COLORS[article.category] || '#94a3b8',
                        border: `1px solid ${CATEGORY_COLORS[article.category] || '#64748b'}40`,
                        padding: '3px 10px', borderRadius: 100, fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
                      }}>
                        {formatCategoryBadge(article.category)}
                      </span>
                      <span style={{ color: '#475569', fontSize: 12, marginLeft: 'auto' }}>{formatDate(article.publishedAt)}</span>
                    </div>
                    <h2 style={{ fontSize: 17, fontWeight: 700, color: '#f1f5f9', margin: '0 0 10px', lineHeight: 1.4 }}>
                      {article.title}
                    </h2>
                    <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.6, margin: '0 0 16px' }}>
                      {stripHtml(article.body).substring(0, 120)}…
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ color: '#475569', fontSize: 12 }}>By {article.authorName}</span>
                      <span style={{ color: '#10b981', fontSize: 13, fontWeight: 600 }}>Read more →</span>
                    </div>
                  </div>
                </article>
              </Link>
            ))}
          </div>
        )}

        {meta.totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 48 }}>
            {page > 1 && (
              <Link href={`/articles?page=${page - 1}`} style={{ padding: '10px 20px', background: 'rgba(255,255,255,0.05)', color: '#94a3b8', borderRadius: 8, textDecoration: 'none', fontSize: 14, border: '1px solid rgba(255,255,255,0.1)' }}>
                ← Previous
              </Link>
            )}
            <span style={{ padding: '10px 20px', color: '#64748b', fontSize: 14 }}>
              Page {page} of {meta.totalPages}
            </span>
            {page < meta.totalPages && (
              <Link href={`/articles?page=${page + 1}`} style={{ padding: '10px 20px', background: 'rgba(16,185,129,0.1)', color: '#10b981', borderRadius: 8, textDecoration: 'none', fontSize: 14, border: '1px solid rgba(16,185,129,0.2)' }}>
                Next →
              </Link>
            )}
          </div>
        )}
      </main>

      <footer style={{ borderTop: '1px solid rgba(255,255,255,0.05)', padding: '32px 24px', textAlign: 'center', color: '#475569', fontSize: 13 }}>
        <p>© {new Date().getFullYear()} FlashMed. All rights reserved. | <Link href="/doctors" style={{ color: '#10b981', textDecoration: 'none' }}>Find Doctors</Link></p>
      </footer>
    </div>
  );
}
