// components/seo.js
import Head from 'next/head';
import {
  SITE_URL,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_DESCRIPTION,
  DEFAULT_IMAGE,
  DEFAULT_IMAGE_ALT,
} from '../../lib/site.mjs';

/**
 * Title, description, canonical URL, Open Graph and Twitter card tags.
 * `path` is the site-relative path with trailing slash (e.g. "/posts/foo/").
 * `image` should be a 1200×630 card; pass `imageWidth`/`imageHeight`/`imageAlt` when it
 * isn't the default one (whose size and alt text are known here).
 * `jsonLd` is an optional structured-data object.
 */
export default function Seo({
  title,
  description = SITE_DESCRIPTION,
  path = '/',
  image = DEFAULT_IMAGE,
  imageWidth,
  imageHeight,
  imageAlt,
  type = 'website',
  publishedTime,
  noindex = false,
  jsonLd,
}) {
  // Pages without a title (the home page) get the tagline so the title isn't just the bare name.
  const fullTitle = title ? `${title} · ${SITE_NAME}` : `${SITE_NAME} — ${SITE_TAGLINE}`;
  const socialTitle = title || fullTitle;
  const url = `${SITE_URL}${path}`;
  const absoluteImage = new URL(image, SITE_URL).href;
  const isDefaultImage = absoluteImage === DEFAULT_IMAGE;
  const width = imageWidth || (isDefaultImage ? 1200 : undefined);
  const height = imageHeight || (isDefaultImage ? 630 : undefined);
  const alt = imageAlt || (isDefaultImage ? DEFAULT_IMAGE_ALT : undefined);

  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      {noindex && <meta name="robots" content="noindex" />}

      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="es_AR" />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={socialTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={absoluteImage} />
      {width && <meta property="og:image:width" content={String(width)} />}
      {height && <meta property="og:image:height" content={String(height)} />}
      {alt && <meta property="og:image:alt" content={alt} />}
      {publishedTime && <meta property="article:published_time" content={publishedTime} />}

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={socialTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={absoluteImage} />
      {alt && <meta name="twitter:image:alt" content={alt} />}

      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      )}
    </Head>
  );
}
