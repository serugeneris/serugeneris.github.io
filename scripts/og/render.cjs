// Renders the 1200×630 social preview cards:
//   scripts/og/default.html -> public/images/og-default.png
//   scripts/og/post.html    -> public/images/og/<post-id>.png, one per post in posts/
// Not part of the build (CI has no browser): run `npm run og` after adding a post or
// editing a template, and commit the PNGs. Posts without a card fall back to og-default.png.
// Needs Playwright with Chromium available.
const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..', '..');
const outDir = path.join(root, 'public', 'images', 'og');
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
  'septiembre', 'octubre', 'noviembre', 'diciembre'];

function formatDate(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return `${d} de ${MONTHS[m - 1]} de ${y}`;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });

  await page.goto('file://' + path.join(__dirname, 'default.html'));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(root, 'public', 'images', 'og-default.png') });
  console.log('Wrote public/images/og-default.png');

  fs.mkdirSync(outDir, { recursive: true });
  const posts = fs.readdirSync(path.join(root, 'posts')).filter((f) => f.endsWith('.md'));
  for (const file of posts) {
    const id = file.replace(/\.md$/, '');
    const { data } = matter(fs.readFileSync(path.join(root, 'posts', file), 'utf8'));
    await page.goto('file://' + path.join(__dirname, 'post.html'));
    await page.evaluate(({ title, date }) => {
      document.getElementById('date').textContent = date;
      document.getElementById('title').textContent = title;
    }, { title: data.title, date: formatDate(data.date) });
    await page.evaluate(() => document.fonts.ready);
    // Shrink long titles until they fit in three lines' worth of height.
    await page.evaluate(() => {
      const h1 = document.getElementById('title');
      let size = 84;
      while (h1.getBoundingClientRect().height > 270 && size > 44) {
        size -= 2;
        h1.style.fontSize = `${size}px`;
      }
    });
    await page.screenshot({ path: path.join(outDir, `${id}.png`) });
    console.log(`Wrote public/images/og/${id}.png`);
  }

  await browser.close();
})();
