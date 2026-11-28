// components/seo.js
import Head from 'next/head';
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION, DEFAULT_IMAGE } from '../../lib/site.mjs';

/**
 * Title, description, canonical URL, Open Graph and Twitter card tags.
 * `path` is the site-relative path with trailing slash (e.g. "/posts/foo/").
 * `jsonLd` is an optional structured-data object.
 */
export default function Seo({
  title,
  description = SITE_DESCRIPTION,
  path = '/',
  image = DEFAULT_IMAGE,
  type = 'website',
  publishedTime,
  noindex = false,
  jsonLd,
}) {
  const fullTitle = title ? `${title} · ${SITE_NAME}` : SITE_NAME;
  const url = `${SITE_URL}${path}`;
  const absoluteImage = new URL(image, SITE_URL).href;

  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      {noindex && <meta name="robots" content="noindex" />}

      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="es_AR" />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={title || SITE_NAME} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={absoluteImage} />
      {publishedTime && <meta property="article:published_time" content={publishedTime} />}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title || SITE_NAME} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={absoluteImage} />

      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      )}
    </Head>
  );
}
