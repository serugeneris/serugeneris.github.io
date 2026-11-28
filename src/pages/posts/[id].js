// pages/posts/[id].js
import Link from 'next/link';
import Layout from '../../components/layout';
import { getAllPostIds, getPostData } from '../../../lib/posts';
import Seo from '../../components/seo';
import { SITE_URL, SITE_NAME, DEFAULT_IMAGE } from '../../../lib/site.mjs';

function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}·${m}·${y}`;
}

export default function Post({ postData }) {
  return (
    <Layout>
      <Seo
        title={postData.title}
        description={postData.description || postData.excerpt}
        path={`/posts/${postData.id}/`}
        // The title card when one has been rendered; otherwise Seo's default card.
        // (The post's own first image isn't 1200×630 and may be WebP, which some previews reject.)
        image={postData.ogImage || undefined}
        imageWidth={postData.ogImage ? 1200 : undefined}
        imageHeight={postData.ogImage ? 630 : undefined}
        imageAlt={postData.ogImage ? `${postData.title} · ${SITE_NAME}` : undefined}
        type="article"
        publishedTime={postData.date}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: postData.title,
          description: postData.description || postData.excerpt,
          datePublished: postData.date,
          image: postData.image || DEFAULT_IMAGE,
          url: `${SITE_URL}/posts/${postData.id}/`,
          inLanguage: 'es-AR',
          publisher: { '@type': 'Organization', name: SITE_NAME },
        }}
      />

      <article className="post-paper">
        <header className="post-header">
          <div className="post-meta">Entrada · <time dateTime={postData.date}>{formatDate(postData.date)}</time></div>
          <h1 className="post-title">{postData.title}</h1>
          {postData.description && (
            <p className="post-dek">{postData.description}</p>
          )}
        </header>

        <div
          className="post-content"
          dangerouslySetInnerHTML={{ __html: postData.contentHtml }}
        />
      </article>

      <div className="back">
        <Link href="/" className="back-link">← Volver al inicio</Link>
      </div>

      <style jsx>{`
        .post-paper {
          background: var(--paper-1);
          padding: 3rem 3.5rem;
          box-shadow: var(--paper-shadow-lg);
          transform: rotate(-0.15deg);
          max-width: 760px;
          margin: 0 auto;
        }

        .post-header {
          padding-bottom: 1.8rem;
          margin-bottom: 2rem;
          border-bottom: 1px dashed var(--rule);
        }

        .post-meta {
          font-family: var(--sans);
          font-size: 0.78rem;
          letter-spacing: 0.22em;
          text-transform: uppercase;
          color: var(--accent);
          font-weight: 700;
          margin-bottom: 1rem;
        }

        .post-title {
          font-family: var(--sans);
          font-weight: 700;
          font-size: clamp(1.8rem, 4vw, 2.8rem);
          line-height: 1.05;
          letter-spacing: -0.02em;
          margin-bottom: 0.8rem;
        }

        .post-dek {
          font-family: var(--serif);
          font-style: italic;
          font-size: 1.1rem;
          color: var(--ink-soft);
          line-height: 1.5;
          margin: 0;
        }

        .post-content {
          font-family: var(--serif);
          font-size: 1.08rem;
          line-height: 1.7;
          color: var(--ink);
        }

        .post-content :global(p),
        .post-content :global(ul),
        .post-content :global(ol),
        .post-content :global(blockquote),
        .post-content :global(pre) {
          margin-bottom: 1.3rem;
        }

        .post-content :global(h2),
        .post-content :global(h3),
        .post-content :global(h4) {
          font-family: var(--sans);
          font-weight: 600;
          letter-spacing: -0.01em;
          margin: 2rem 0 0.8rem;
          line-height: 1.2;
        }

        .post-content :global(h2) { font-size: 1.6rem; }
        .post-content :global(h3) { font-size: 1.3rem; }
        .post-content :global(h4) { font-size: 1.1rem; }

        .post-content :global(a) {
          color: var(--accent);
          border-bottom: 1px solid var(--accent);
          padding-bottom: 1px;
        }

        .post-content :global(a:hover) {
          background: var(--accent);
          color: var(--paper-1);
          border-bottom-color: transparent;
        }

        .post-content :global(ul),
        .post-content :global(ol) {
          padding-left: 1.5rem;
        }

        .post-content :global(li) {
          margin-bottom: 0.4rem;
        }

        .post-content :global(blockquote) {
          border-left: 3px solid var(--accent);
          padding: 0.2rem 0 0.2rem 1.2rem;
          font-style: italic;
          color: var(--ink-soft);
        }

        .post-content :global(img) {
          max-width: 100%;
          height: auto;
          display: block;
          margin: 1.5rem auto;
          box-shadow: 3px 4px 0 rgba(26, 22, 18, 0.18);
        }

        .post-content :global(em) {
          font-style: italic;
        }

        .post-content :global(strong) {
          font-weight: 600;
        }

        .post-content :global(hr) {
          border: 0;
          border-top: 1px dashed var(--rule);
          margin: 2rem 0;
        }

        .back {
          margin: 3rem auto 0;
          max-width: 760px;
          text-align: left;
        }

        .back :global(a.back-link) {
          font-family: var(--sans);
          font-weight: 600;
          font-size: 0.88rem;
          background: var(--paper-3);
          padding: 0.6rem 1rem;
          display: inline-block;
          transform: rotate(-1deg);
          box-shadow: 2px 3px 0 rgba(26, 22, 18, 0.15);
          border-bottom: none;
          color: var(--ink);
        }

        .back :global(a.back-link:hover) {
          color: var(--accent);
          transform: rotate(0deg) translateY(-2px);
        }

        @media (max-width: 720px) {
          .post-paper {
            padding: 2rem 1.5rem;
          }

          .post-content {
            font-size: 1rem;
          }
        }
      `}</style>
    </Layout>
  );
}

export async function getStaticPaths() {
  const paths = getAllPostIds();
  return {
    paths,
    fallback: false,
  };
}

export async function getStaticProps({ params }) {
  const postData = await getPostData(params.id);
  return {
    props: {
      postData,
    },
  };
}
