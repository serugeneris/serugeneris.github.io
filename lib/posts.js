// lib/posts.js
import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

import { SITE_URL } from './site.mjs';

const postsDirectory = path.join(process.cwd(), 'posts');
const publicDirectory = path.join(process.cwd(), 'public');
const EXCERPT_LENGTH = 150;

function getPostFileNames() {
  return fs.readdirSync(postsDirectory).filter((fileName) => fileName.endsWith('.md'));
}

function readPost(id) {
  const fileContents = fs.readFileSync(path.join(postsDirectory, `${id}.md`), 'utf8');
  return matter(fileContents);
}

// First Markdown image in the body, as an absolute URL (or null).
function firstImage(content) {
  const match = content.match(/!\[.*?\]\((.*?)\)/);
  return match ? new URL(match[1], SITE_URL).href : null;
}

// Social card rendered by `npm run og` (scripts/og/render.cjs), if there is one for this post.
function socialCard(id) {
  const file = path.join(publicDirectory, 'images', 'og', `${id}.png`);
  return fs.existsSync(file) ? `${SITE_URL}/images/og/${id}.png` : null;
}

function makeExcerpt(content) {
  const text = content
    .replace(/!\[.*?\]\(.*?\)/g, '') // Remove images
    .replace(/\[(.*?)\]\(.*?\)/g, '$1') // Replace links with just their text
    .replace(/#{1,6}\s+/g, '') // Remove heading markers
    .replace(/[*_`>]/g, '') // Remove emphasis/code/quote markers
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH).trim()}...` : text;
}

function postSummary(id, matterResult) {
  return {
    id,
    excerpt: makeExcerpt(matterResult.content),
    image: firstImage(matterResult.content),
    ogImage: socialCard(id),
    ...matterResult.data,
  };
}

function findImages(node, found = []) {
  if (node.type === 'image') found.push(node);
  (node.children || []).forEach((child) => findImages(child, found));
  return found;
}

// Remark plugin: give local images their intrinsic width/height (so the page doesn't
// jump while they load) and lazy-load every image except the first, which is usually
// the hero at the top of the post.
function remarkImageAttributes() {
  return async (tree) => {
    const { default: sharp } = await import('sharp');
    const images = findImages(tree);
    await Promise.all(
      images.map(async (node, index) => {
        const props = { decoding: 'async' };
        if (index > 0) props.loading = 'lazy';
        if (node.url.startsWith('/')) {
          const { width, height } = await sharp(path.join(publicDirectory, node.url)).metadata();
          Object.assign(props, { width, height });
        }
        node.data = { ...node.data, hProperties: { ...node.data?.hProperties, ...props } };
      })
    );
  };
}

export function getSortedPostsData() {
  const allPostsData = getPostFileNames().map((fileName) => {
    const id = fileName.replace(/\.md$/, '');
    return postSummary(id, readPost(id));
  });

  return allPostsData.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getAllPostIds() {
  return getPostFileNames().map((fileName) => ({
    params: { id: fileName.replace(/\.md$/, '') },
  }));
}

export async function getPostData(id) {
  const matterResult = readPost(id);

  const { remark } = await import('remark');
  const html = (await import('remark-html')).default;
  const { defaultSchema } = await import('hast-util-sanitize');
  // Keep remark-html's default sanitizing, but let images keep their loading hints.
  const schema = {
    ...defaultSchema,
    attributes: {
      ...defaultSchema.attributes,
      img: [...(defaultSchema.attributes.img || []), 'loading', 'decoding'],
    },
  };
  const processedContent = await remark()
    .use(remarkImageAttributes)
    .use(html, { sanitize: schema })
    .process(matterResult.content);

  return {
    ...postSummary(id, matterResult),
    contentHtml: processedContent.toString(),
  };
}
