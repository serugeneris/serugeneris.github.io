#!/usr/bin/env node
// Looks up cover images on Open Library for books that don't have one yet.
//
//   node scripts/fetch-covers.mjs <books.json> [out-prefix]
//
// <books.json> is an array of { id, title, author, publisher }, exported with:
//   select json_agg(json_build_object('id', id, 'title', title, 'author', author,
//     'publisher', publisher) order by id) from public.books where cover_url is null;
//
// Writes <out-prefix>.json (every match and miss, for review) and <out-prefix>.sql
// (one guarded UPDATE per match). Review the JSON, drop bad matches from the SQL,
// then run it. It's a data change, not schema, so it doesn't need a migration.
//
// Books have no ISBNs, so matching is by title + author text search. A result is
// accepted only if a word of the author's name and most of the title words match. Among
// the editions, the search prefers a Spanish one, so the cover is usually the
// edition on the shelf; failing that, it uses the work's default cover.
// Cover URLs are by cover id, which Open Library serves without rate limits.

import { readFile, writeFile } from 'node:fs/promises';

const [input, outPrefix = 'covers'] = process.argv.slice(2);
if (!input) {
  console.error('usage: node scripts/fetch-covers.mjs <books.json> [out-prefix]');
  process.exit(1);
}

const FIELDS = [
  'key', 'title', 'author_name', 'cover_i',
  'editions', 'editions.key', 'editions.title', 'editions.cover_i', 'editions.language',
].join(',');

const STOPWORDS = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'de', 'del', 'y', 'e', 'en', 'a', 'por', 'para', 'con', 'que', 'the', 'of', 'and']);

const normalize = (s) => (s ?? '')
  .normalize('NFD').replace(/\p{M}/gu, '')
  .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const words = (s) => normalize(s).split(' ').filter((w) => w && !STOPWORDS.has(w));

// Drop "(trilogía)", "tomo 2" style annotations that aren't part of the published title.
const cleanTitle = (t) => t.replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function search(q) {
  const url = new URL('https://openlibrary.org/search.json');
  url.search = new URLSearchParams({ q, lang: 'es', fields: FIELDS, limit: '5' });
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'contrasentido-library-covers/1.0' } });
      if (res.ok) return (await res.json()).docs ?? [];
      if (res.status !== 429 && res.status < 500) throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      if (attempt >= 4) throw err;
    }
    await sleep(2000 * attempt);
  }
}

// Fraction of the shelf title's words found in a candidate title.
function titleScore(bookTitle, candidate) {
  const want = words(cleanTitle(bookTitle));
  if (!want.length) return 0;
  const have = new Set(words(candidate));
  return want.filter((w) => have.has(w)).length / want.length;
}

function authorMatches(bookAuthor, authorNames) {
  if (!bookAuthor) return true;
  const have = normalize((authorNames ?? []).join(' '));
  // Any substantial name word is enough: shelf data is often "surname" or misspelt first names.
  return words(bookAuthor).filter((w) => w.length >= 4).some((w) => have.includes(w));
}

function pick(book, docs) {
  const minScore = book.author ? 0.6 : 0.9;
  for (const doc of docs) {
    if (!authorMatches(book.author, doc.author_name)) continue;
    const edition = doc.editions?.docs?.[0];
    const score = Math.max(titleScore(book.title, doc.title), titleScore(book.title, edition?.title));
    if (score < minScore) continue;
    const spanish = edition?.language?.includes('spa');
    if (edition?.cover_i > 0) {
      return { coverId: edition.cover_i, source: spanish ? 'edition-spa' : 'edition', olKey: edition.key, olTitle: edition.title, score };
    }
    // The work's default cover is often a foreign edition: only use it when the
    // work's own title matches what's on the shelf.
    if (doc.cover_i > 0 && titleScore(book.title, doc.title) >= minScore) {
      return { coverId: doc.cover_i, source: 'work', olKey: doc.key, olTitle: doc.title, score };
    }
  }
  return null;
}

const books = JSON.parse(await readFile(input, 'utf8'));
const results = new Array(books.length);
let done = 0;

async function lookup(book) {
  const surname = book.author ? normalize(book.author).split(' ').at(-1) : '';
  const queries = [
    `${cleanTitle(book.title)} ${book.author ?? ''}`.trim(),
    `${cleanTitle(book.title)} ${surname}`.trim(),
  ].filter((q, idx, all) => all.indexOf(q) === idx);

  for (const q of queries) {
    const match = pick(book, await search(q));
    await sleep(1000);
    if (match) return match;
  }
  return null;
}

// A few lookups in flight at once: searches take seconds to answer, and this stays
// well under Open Library's request-rate guidance.
const CONCURRENCY = 3;
let next = 0;
await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  while (next < books.length) {
    const i = next++;
    const book = books[i];
    let match = null;
    try {
      match = await lookup(book);
    } catch (err) {
      console.error(`#${book.id} ${book.title}: ${err.message}`);
    }
    const cover_url = match ? `https://covers.openlibrary.org/b/id/${match.coverId}-M.jpg` : null;
    results[i] = { ...book, cover_url, ...match };
    console.log(`[${++done}/${books.length}] ${match ? match.source.padEnd(11) : 'miss'.padEnd(11)} ${book.title} — ${book.author ?? ''}`);
  }
}));

const matched = results.filter((r) => r.cover_url);
const sqlString = (s) => `'${s.replace(/'/g, "''")}'`;
const sql = [
  `-- ${matched.length} of ${results.length} books matched on Open Library`,
  'begin;',
  ...matched.map((r) => `update public.books set cover_url = ${sqlString(r.cover_url)} where id = ${r.id} and cover_url is null;`),
  'commit;',
  '',
].join('\n');

await writeFile(`${outPrefix}.json`, JSON.stringify(results, null, 2));
await writeFile(`${outPrefix}.sql`, sql);
console.log(`\n${matched.length}/${results.length} matched → ${outPrefix}.json, ${outPrefix}.sql`);
