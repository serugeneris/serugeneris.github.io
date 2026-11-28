// pages/index.js
import { useState, useCallback } from 'react';
import Link from 'next/link';
import Layout from '../components/layout';
import Search from '../components/search';
import Seo from '../components/seo';
import { getSortedPostsData } from '../../lib/posts';
import { SITE_NAME, SITE_URL } from '../../lib/site.mjs';

function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}·${m}·${y}`;
}

export default function Home({ allPostsData }) {
  const [filteredPosts, setFilteredPosts] = useState(allPostsData);
  const [isSearching, setIsSearching] = useState(false);

  const latestPost = allPostsData[0];
  const total = allPostsData.length;
  const otherPosts = isSearching ? filteredPosts : allPostsData.slice(1);

  const handleSearch = useCallback((query) => {
    if (!query.trim()) {
      setFilteredPosts(allPostsData);
      setIsSearching(false);
      return;
    }
    const lowerCaseQuery = query.toLowerCase();
    const results = allPostsData.filter(post => {
      return (
        post.title.toLowerCase().includes(lowerCaseQuery) ||
        post.excerpt.toLowerCase().includes(lowerCaseQuery) ||
        (post.description || '').toLowerCase().includes(lowerCaseQuery) ||
        (post.tags && post.tags.some(tag => tag.toLowerCase().includes(lowerCaseQuery)))
      );
    });
    setFilteredPosts(results);
    setIsSearching(true);
  }, [allPostsData]);

  return (
    <Layout home>
      <Seo
        description="Contrasentido: ensayos, lecturas y notas desde Buenos Aires. Política, educación, tecnología y cultura."
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Blog',
          name: SITE_NAME,
          url: `${SITE_URL}/`,
          inLanguage: 'es-AR',
        }}
      />

      {latestPost && (
        <section className="featured">
          <article className="featured-paper">
            <span className="stamp">Última</span>
            <div className="num">№ {String(total).padStart(2, '0')} · <time dateTime={latestPost.date}>{formatDate(latestPost.date)}</time></div>
            <h2 className="featured-title">
              <Link href={`/posts/${latestPost.id}`}>{latestPost.title}</Link>
            </h2>
            <p className="dek">{latestPost.description}</p>
            <Link href={`/posts/${latestPost.id}`} className="read">Leer la entrada →</Link>
          </article>
          <div className="floater">Vol. III &nbsp;·&nbsp; № {String(total).padStart(2, '0')}</div>
        </section>
      )}

      <div className="sec">
        <h3 className="sec-title">{isSearching ? 'resultados' : 'archivo'}</h3>
        <span className="rule"></span>
        <span className="count" aria-live="polite">
          {otherPosts.length} {otherPosts.length === 1 ? 'entrada' : 'entradas'}
        </span>
      </div>

      <div className="search-row">
        <Search onSearch={handleSearch} />
      </div>

      {otherPosts.length > 0 ? (
        <div className="grid">
          {otherPosts.map((post, i) => {
            const num = String(total - allPostsData.indexOf(post)).padStart(2, '0');
            const tone = ['peach', 'sage', 'sand', 'paper1', 'peach', 'sage'][i % 6];
            return (
              <article key={post.id} className={`card card-${tone} card-${i % 4}`}>
                <span className="card-num">№ {num}</span>
                <h3 className="card-title">
                  <Link href={`/posts/${post.id}`}>{post.title}</Link>
                </h3>
                <p className="card-desc">{post.description}</p>
                <div className="card-footer"><time dateTime={post.date}>{formatDate(post.date)}</time></div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="no-posts">No se encontraron entradas que coincidan con los términos de búsqueda.</p>
      )}

      <section className="library">
        <span className="pin"></span>
        <div className="library-paper">
          <span className="library-icon">§</span>
          <div className="library-text">
            <h3>¿Querés pedir un libro prestado?</h3>
            <p>Una biblioteca chica, abierta. Pedidos y devoluciones.</p>
          </div>
          <Link href="/books/" className="library-btn">Biblioteca →</Link>
        </div>
      </section>

      <style jsx>{`
        /* Featured */
        .featured {
          margin-bottom: 4rem;
          position: relative;
        }

        .featured-paper {
          background: var(--paper-1);
          padding: 2.5rem 3rem;
          transform: rotate(0.2deg);
          box-shadow: var(--paper-shadow-lg);
          position: relative;
          min-height: 280px;
        }

        .stamp {
          position: absolute;
          top: 1.2rem;
          right: 2rem;
          background: var(--accent);
          color: var(--paper-1);
          padding: 0.4rem 0.9rem;
          font-family: var(--sans);
          font-size: 0.72rem;
          letter-spacing: 0.22em;
          text-transform: uppercase;
          font-weight: 700;
          transform: rotate(2.5deg);
        }

        .num {
          font-family: var(--serif);
          font-style: italic;
          font-size: 1rem;
          color: var(--muted);
          margin-bottom: 0.6rem;
        }

        .featured-title {
          font-family: var(--sans);
          font-weight: 600;
          font-size: clamp(2rem, 4.5vw, 3.2rem);
          line-height: 1.02;
          letter-spacing: -0.02em;
          margin-bottom: 1rem;
          max-width: 700px;
        }

        .featured-title :global(a) {
          color: inherit;
          border-bottom: none;
        }

        .featured-title :global(a:hover) {
          color: var(--accent);
        }

        .dek {
          font-family: var(--serif);
          font-size: 1.1rem;
          line-height: 1.5;
          max-width: 580px;
          margin-bottom: 1.2rem;
        }

        .featured-paper :global(a.read) {
          display: inline-block;
          font-family: var(--sans);
          font-weight: 600;
          font-size: 0.92rem;
          color: var(--accent);
          text-decoration: underline;
          text-decoration-thickness: 2px;
          text-underline-offset: 0.2em;
          border-bottom: none;
        }

        .featured-paper :global(a.read:hover) {
          color: var(--ink);
        }

        .floater {
          position: absolute;
          bottom: -1.5rem;
          right: 2rem;
          background: var(--paper-3);
          padding: 0.7rem 1.1rem;
          transform: rotate(-3deg);
          font-family: var(--sans);
          font-size: 0.85rem;
          font-weight: 600;
          box-shadow: 2px 3px 0 rgba(26, 22, 18, 0.15);
        }

        /* Section divider */
        .sec {
          display: flex;
          align-items: baseline;
          gap: 1rem;
          margin: 3rem 0 1.5rem;
        }

        .sec-title {
          font-family: var(--sans);
          font-weight: 700;
          font-size: 1.4rem;
          background: var(--paper-2);
          padding: 0.4rem 0.9rem;
          transform: rotate(-1deg);
        }

        .rule {
          flex: 1;
          border-top: 2px dashed var(--ink);
          opacity: 0.4;
        }

        .count {
          font-family: var(--sans);
          font-size: 0.78rem;
          color: var(--muted);
          font-weight: 500;
        }

        /* Search row */
        .search-row {
          margin-bottom: 1.5rem;
        }

        /* Grid */
        .grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 2rem 2.5rem;
        }

        .card {
          padding: 1.5rem 1.8rem;
          position: relative;
          box-shadow: var(--paper-shadow);
          transition: transform 0.2s;
        }

        .card-peach { background: var(--paper-2); }
        .card-sage { background: var(--paper-3); }
        .card-sand { background: var(--paper-5); }
        .card-paper1 { background: var(--paper-1); }

        .card-0 { transform: rotate(-0.6deg); }
        .card-1 { transform: rotate(0.4deg); margin-top: 1.5rem; }
        .card-2 { transform: rotate(0.5deg); }
        .card-3 { transform: rotate(-0.3deg); margin-top: 1rem; }

        .card:hover {
          transform: rotate(0deg) translateY(-3px);
        }

        .card-num {
          font-family: var(--serif);
          font-style: italic;
          font-size: 1.4rem;
          color: var(--muted);
          position: absolute;
          top: 1rem;
          right: 1.2rem;
        }

        .card-title {
          font-family: var(--sans);
          font-weight: 600;
          font-size: 1.6rem;
          line-height: 1.1;
          letter-spacing: -0.01em;
          margin-bottom: 0.5rem;
          max-width: 85%;
        }

        .card-title :global(a) {
          color: inherit;
          border-bottom: none;
        }

        .card-title :global(a:hover) {
          color: var(--accent);
        }

        .card-desc {
          font-family: var(--serif);
          color: var(--ink);
          font-size: 0.98rem;
          margin-bottom: 0.8rem;
        }

        .card-footer {
          font-family: var(--sans);
          font-size: 0.75rem;
          color: var(--muted);
          padding-top: 0.7rem;
          border-top: 1px dashed rgba(26, 22, 18, 0.2);
          font-weight: 500;
        }

        .no-posts {
          text-align: center;
          color: var(--muted);
          font-style: italic;
          padding: 2rem 0;
        }

        /* Library postcard */
        .library {
          margin-top: 4rem;
          position: relative;
        }

        .pin {
          position: absolute;
          top: -8px;
          left: 50%;
          transform: translateX(-50%);
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: var(--accent);
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.4);
          border: 2px solid rgba(255, 255, 255, 0.5);
          z-index: 2;
        }

        .library-paper {
          background: var(--paper-4);
          padding: 2rem 2.5rem;
          transform: rotate(-0.5deg);
          display: grid;
          grid-template-columns: auto 1fr auto;
          gap: 1.5rem;
          align-items: center;
          box-shadow: var(--paper-shadow-lg);
        }

        .library-icon {
          font-family: var(--serif);
          font-style: italic;
          font-size: 3rem;
          line-height: 1;
          color: var(--paper-1);
        }

        .library-text :global(h3) {
          font-family: var(--sans);
          font-weight: 600;
          font-size: 1.4rem;
          color: var(--paper-1);
          margin-bottom: 0.2rem;
        }

        .library-text :global(p) {
          font-family: var(--serif);
          color: rgba(247, 241, 222, 0.85);
          font-size: 0.95rem;
          margin: 0;
        }

        .library-paper :global(a.library-btn) {
          font-family: var(--sans);
          font-size: 0.78rem;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          font-weight: 700;
          padding: 0.7rem 1.1rem;
          background: var(--paper-1);
          color: var(--ink);
          white-space: nowrap;
          border-bottom: none;
        }

        .library-paper :global(a.library-btn:hover) {
          background: var(--paper-2);
          color: var(--ink);
        }

        @media (max-width: 760px) {
          .featured-paper {
            padding: 2rem 1.5rem;
          }

          .stamp {
            top: 0.8rem;
            right: 1rem;
          }

          .floater {
            display: none;
          }

          .grid {
            grid-template-columns: 1fr;
            gap: 1.5rem;
          }

          .card-0, .card-1, .card-2, .card-3 {
            margin-top: 0;
          }

          .library-paper {
            grid-template-columns: 1fr;
            text-align: left;
            padding: 1.5rem 1.8rem;
          }
        }
      `}</style>
    </Layout>
  );
}

export async function getStaticProps() {
  const allPostsData = getSortedPostsData();
  return {
    props: {
      allPostsData,
    },
  };
}
