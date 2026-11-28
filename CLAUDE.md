# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — local dev server at http://localhost:3000
- `npm run build` — static export into `out/` (Next.js `output: 'export'`); `postbuild` then runs `scripts/generate-feeds.mjs` to write `out/feed.xml` and `out/sitemap.xml`
- `npm run lint` — `next lint`
- `npm run deploy` — builds and pushes `out/` to GitHub Pages via `gh-pages` (manual; CI usually handles this)

The site is also auto-deployed on push to `main` by `.github/workflows/nextjs.yml`, which builds and uploads `out/` as a GitHub Pages artifact. The workflow injects `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from repo secrets at build time.

Node version: **20.19.0** (pinned in the workflow).

No test suite is configured.

## Architecture

This is a **static-exported Next.js site** (Pages Router) deployed to GitHub Pages, with a small dynamic "library" area backed by Supabase. Two distinct surfaces share one app:

### 1. Blog (`/`, `/posts/[id]`) — fully static, built from Markdown

- Posts live as Markdown files in **`/posts/*.md`** at the repo root (not inside `src/`). Front matter (`title`, `date`, `description`, optional `tags`) is parsed by `gray-matter`.
- All post loading goes through **`lib/posts.js`** (also at repo root, not `src/lib`). It reads from `posts/` via `fs` at build time and:
  - Derives `excerpt` and first-image `image` directly from the Markdown body using regex.
  - Site URL/name/description live in **`lib/site.mjs`** (`.mjs` so the Node feed script can import it too); use it instead of hardcoding `https://contrasentido.ar`.
- Page `<head>` metadata (title, description, canonical, Open Graph, Twitter, JSON-LD) goes through **`src/components/seo.js`**.
- Routing: `src/pages/index.jsx` (home, lists posts, client-side search) and `src/pages/posts/[id].js` (post page). Both use `getStaticProps` / `getStaticPaths` — required by `output: 'export'`.

### 2. Library (`/books/*`) — client-rendered, talks to Supabase

- Pages: `src/pages/books/{index,login,my-loans,admin}.tsx`.
- All data access goes through **`src/lib/supabase.ts`** (`getSupabase()` returns a lazily-created singleton; throws if env vars are missing). Domain types (`Book`, `Loan`, `BookComment`, `Profile`) are exported from this file — reuse them, don't redeclare.
- Auth/session state lives in **`src/lib/useUser.ts`** (`useUser`, `useIsAdmin`). Admin status is a Supabase row in `public.admins` keyed by `user_id`.
- Because this is a static export, every books page must work as a client-only render — do not add `getServerSideProps`, API routes, or middleware.

### Supabase

- Schema of record: **`supabase/schema.sql`**. `supabase/seed-library.sql` is data, kept separate.
- **Do not edit the live DB via the SQL editor.** Apply changes through the Supabase MCP `apply_migration` so they get tracked in `supabase_migrations.schema_migrations`, then update `schema.sql` to match. See `supabase/README.md`.
- Admin bootstrap: after first sign-in via `/books/login`, insert the user's UUID into `public.admins`.

### Build-time constraints

- `next.config.mjs` sets `output: 'export'`, `trailingSlash: true`, `distDir: 'out'`, `images.unoptimized: true`. Any code requiring a Node server at runtime (API routes, ISR, middleware, `getServerSideProps`, optimized images) will break the build.
- `@/*` resolves to `src/*` (tsconfig path alias). Note the import asymmetry: blog code at `src/pages/index.jsx` reaches the root `lib/posts.js` via `../../lib/posts`, while library code uses `@/lib/...` for `src/lib/*`.

## Conventions

- Mixed JS/TS is intentional and allowed (`allowJs: true`). Blog surface is `.js`/`.jsx`; library surface is `.ts`/`.tsx`. Keep new code in the style of the surface you're editing.
- Styling is inline `<style jsx>` in components (see `src/components/layout.js`) plus global styles in `src/styles/`. There is no CSS framework.
