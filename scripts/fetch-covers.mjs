#!/usr/bin/env node
// Looks up cover images for books that don't have one yet: Open Library first,
// then Google Books for whatever Open Library doesn't have.
//
//   node scripts/fetch-covers.mjs <books.json> [out-prefix] [--sources=openlibrary,google]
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
//
// Google Books covers recent Spanish-language and Argentine titles much better, but
// needs an API key (Books API enabled): set GOOGLE_BOOKS_API_KEY. The free quota is
// 1,000 searches a day, up to two per book.

import { readFile, writeFile } from 'node:fs/promises';

const args = process.argv.slice(2);
const [input, outPrefix = 'covers'] = args.filter((a) => !a.startsWith('--'));
const sources = (args.find((a) => a.startsWith('--sources='))?.split('=')[1] ?? 'openlibrary,google').split(',');
if (!input || !sources.every((s) => ['openlibrary', 'google'].includes(s))) {
  console.error('usage: node scripts/fetch-covers.mjs <books.json> [out-prefix] [--sources=openlibrary,google]');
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

async function getJson(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'contrasentido-library-covers/1.0' } });
      if (res.ok) return await res.json();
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

const minScoreFor = (book) => (book.author ? 0.6 : 0.9);

async function searchOpenLibrary(q) {
  const url = new URL('https://openlibrary.org/search.json');
  url.search = new URLSearchParams({ q, lang: 'es', fields: FIELDS, limit: '5' });
  return (await getJson(url)).docs ?? [];
}

function pickOpenLibrary(book, docs) {
  const minScore = minScoreFor(book);
  for (const doc of docs) {
    if (!authorMatches(book.author, doc.author_name)) continue;
    const edition = doc.editions?.docs?.[0];
    const score = Math.max(titleScore(book.title, doc.title), titleScore(book.title, edition?.title));
    if (score < minScore) continue;
    const spanish = edition?.language?.includes('spa');
    if (edition?.cover_i > 0) {
      return { cover_url: olCover(edition.cover_i), source: spanish ? 'ol-edition-spa' : 'ol-edition', matchKey: edition.key, matchTitle: edition.title, score };
    }
    // The work's default cover is often a foreign edition: only use it when the
    // work's own title matches what's on the shelf.
    if (doc.cover_i > 0 && titleScore(book.title, doc.title) >= minScore) {
      return { cover_url: olCover(doc.cover_i), source: 'ol-work', matchKey: doc.key, matchTitle: doc.title, score };
    }
  }
  return null;
}

const olCover = (id) => `https://covers.openlibrary.org/b/id/${id}-M.jpg`;

async function searchGoogle(q) {
  const url = new URL('https://www.googleapis.com/books/v1/volumes');
  url.search = new URLSearchParams({
    q,
    country: 'AR', // required: requests without a location are refused
    maxResults: '5',
    fields: 'items(id,volumeInfo(title,subtitle,authors,language,imageLinks/thumbnail))',
  });
  if (process.env.GOOGLE_BOOKS_API_KEY) url.searchParams.set('key', process.env.GOOGLE_BOOKS_API_KEY);
  return (await getJson(url)).items ?? [];
}

function pickGoogle(book, items) {
  const minScore = minScoreFor(book);
  const candidates = items
    .filter((it) => it.volumeInfo?.imageLinks?.thumbnail && authorMatches(book.author, it.volumeInfo.authors))
    .map((it) => {
      const v = it.volumeInfo;
      const score = Math.max(titleScore(book.title, v.title), titleScore(book.title, `${v.title} ${v.subtitle ?? ''}`));
      return { it, score, spanish: v.language === 'es' };
    })
    // Also require most of the candidate's own title to be on the shelf title, so
    // "Historia social del conocimiento Vol. II" can't stand in for "¿Qué es la
    // historia del conocimiento?" (the subtitle is left out of this check).
    .filter((c) => c.score >= minScore && titleScore(c.it.volumeInfo.title, book.title) >= 0.5)
    // Spanish editions first, then the closest title.
    .sort((a, b) => (b.spanish - a.spanish) || (b.score - a.score));
  const best = candidates[0];
  if (!best) return null;
  return {
    cover_url: `https://books.google.com/books/content?id=${best.it.id}&printsec=frontcover&img=1&zoom=1`,
    source: best.spanish ? 'google-spa' : 'google',
    matchKey: best.it.id,
    matchTitle: best.it.volumeInfo.title,
    score: best.score,
  };
}

const books = JSON.parse(await readFile(input, 'utf8'));
const results = new Array(books.length);
let done = 0;

const unique = (qs) => qs.filter((q, idx) => q && qs.indexOf(q) === idx);

async function lookup(book) {
  const title = cleanTitle(book.title);
  const surname = book.author ? normalize(book.author).split(' ').at(-1) : '';
  const providers = {
    openlibrary: {
      queries: unique([`${title} ${book.author ?? ''}`.trim(), `${title} ${surname}`.trim()]),
      search: searchOpenLibrary,
      pick: pickOpenLibrary,
    },
    google: {
      queries: unique([surname ? `intitle:${title} inauthor:${surname}` : `intitle:${title}`, `${title} ${surname}`.trim()]),
      search: searchGoogle,
      pick: pickGoogle,
    },
  };
  for (const name of sources) {
    const { queries, search, pick } = providers[name];
    for (const q of queries) {
      const match = pick(book, await search(q));
      await sleep(1000);
      if (match) return match;
    }
  }
  return null;
}

// A few lookups in flight at once: searches take seconds to answer, and this stays
// well under both services' request-rate guidance.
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
    results[i] = { ...book, cover_url: null, ...match };
    console.log(`[${++done}/${books.length}] ${(match?.source ?? 'miss').padEnd(14)} ${book.title} — ${book.author ?? ''}`);
  }
}));

const matched = results.filter((r) => r.cover_url);
const sqlString = (s) => `'${s.replace(/'/g, "''")}'`;
const sql = [
  `-- ${matched.length} of ${results.length} books matched (${sources.join(', ')})`,
  'begin;',
  ...matched.map((r) => `update public.books set cover_url = ${sqlString(r.cover_url)} where id = ${r.id} and cover_url is null;`),
  'commit;',
  '',
].join('\n');

await writeFile(`${outPrefix}.json`, JSON.stringify(results, null, 2));
await writeFile(`${outPrefix}.sql`, sql);
console.log(`\n${matched.length}/${results.length} matched → ${outPrefix}.json, ${outPrefix}.sql`);
