# Contrasentido

Source for [contrasentido.ar](https://contrasentido.ar): a Spanish-language blog of essays,
readings and notes from Buenos Aires, plus a small lending library (`/books/`) backed by Supabase.

Built with Next.js (Pages Router) as a fully static export and deployed to GitHub Pages.

## Development

Requires Node 20.19+.

```bash
npm ci
cp .env.local.example .env.local   # Supabase URL and anon key, only needed for /books/
npm run dev                        # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Local dev server |
| `npm run build` | Static export to `out/`, then writes `feed.xml` and `sitemap.xml` |
| `npm run lint` | ESLint |
| `npm run og` | Renders the social preview cards (needs Playwright with Chromium) |
| `npm run optimize-image -- <file>` | Converts an image to WebP (max 1600px wide) for use in a post |
| `npm run icons` | Renders the favicon set from `public/icon.svg` |
| `npm run covers -- <books.json> [out]` | Looks up covers (Open Library, then Google Books with `GOOGLE_BOOKS_API_KEY`) for library books without one; writes a review JSON and an UPDATE script (see the header of `scripts/fetch-covers.mjs`) |

Pull requests are linted and built by CI; pushes to `main` deploy automatically.

## Writing a post

1. Add `posts/<slug>.md` with front matter:

   ```markdown
   ---
   title: "Título de la entrada"
   date: "2026-01-17"
   description: "Una o dos oraciones para la portada, buscadores y redes."
   ---
   ```

2. Put images in `public/images/`, run `npm run optimize-image -- public/images/<file>`,
   delete the original and reference the `.webp`. Write alt text that describes the image:
   `![Descripción de la imagen](/images/<file>.webp)`.
3. Run `npm run og` to render the post's social card, and commit
   `public/images/og/<slug>.png` along with the post.

## Library

The `/books/` pages talk to Supabase from the browser. Schema, migrations and setup are in
[`supabase/README.md`](supabase/README.md).

## License

[Apache 2.0](LICENSE)
