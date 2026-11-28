// scripts/generate-feeds.mjs
// Runs after `next build` (npm "postbuild") and writes feed.xml and
// sitemap.xml into out/, built from the Markdown posts in posts/.
import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { remark } from 'remark';
import html from 'remark-html';
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION } from '../lib/site.mjs';

const postsDir = path.join(process.cwd(), 'posts');
const outDir = path.join(process.cwd(), 'out');

// Static pages worth indexing. Login, admin and personal loan pages are excluded.
const STATIC_PAGES = ['/', '/books/'];

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Feed readers show content outside the site, so root-relative URLs must be absolute.
function absolutizeUrls(htmlStr) {
  return htmlStr.replace(/(src|href)="\/(?!\/)/g, `$1="${SITE_URL}/`);
}

async function loadPosts() {
  const files = fs.readdirSync(postsDir).filter((f) => f.endsWith('.md'));
  const posts = await Promise.all(
    files.map(async (file) => {
      const id = file.replace(/\.md$/, '');
      const { data, content } = matter(fs.readFileSync(path.join(postsDir, file), 'utf8'));
      const rendered = await remark().use(html).process(content);
      return {
        id,
        title: data.title ?? id,
        description: data.description ?? '',
        date: data.date,
        url: `${SITE_URL}/posts/${id}/`,
        html: absolutizeUrls(rendered.toString()),
      };
    }),
  );
  return posts.sort((a, b) => (a.date < b.date ? 1 : -1));
}

function buildFeed(posts) {
  const items = posts
    .map(
      (p) => `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${p.url}</link>
      <guid isPermaLink="true">${p.url}</guid>
      <pubDate>${new Date(`${p.date}T12:00:00-03:00`).toUTCString()}</pubDate>
      <description>${escapeXml(p.description)}</description>
      <content:encoded><![CDATA[${p.html.replace(/]]>/g, ']]]]><![CDATA[>')}]]></content:encoded>
    </item>`,
    )
    .join('\n');

  const lastBuild = posts[0] ? new Date(`${posts[0].date}T12:00:00-03:00`).toUTCString() : new Date().toUTCString();

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${SITE_URL}/</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>es-AR</language>
    <lastBuildDate>${lastBuild}</lastBuildDate>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

function buildSitemap(posts) {
  const latest = posts[0]?.date;
  const urls = [
    ...STATIC_PAGES.map((p) => ({ loc: `${SITE_URL}${p}`, lastmod: p === '/' ? latest : undefined })),
    ...posts.map((p) => ({ loc: p.url, lastmod: p.date })),
  ];
  const body = urls
    .map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}
  </url>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;
}

const posts = await loadPosts();
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'feed.xml'), buildFeed(posts));
fs.writeFileSync(path.join(outDir, 'sitemap.xml'), buildSitemap(posts));
console.log(`Wrote feed.xml and sitemap.xml (${posts.length} posts) to out/`);
