// lib/posts.js
import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

import { SITE_URL } from './site.mjs';

const postsDirectory = path.join(process.cwd(), 'posts');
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
    ...matterResult.data,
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
  const processedContent = await remark().use(html).process(matterResult.content);

  return {
    ...postSummary(id, matterResult),
    contentHtml: processedContent.toString(),
  };
}
