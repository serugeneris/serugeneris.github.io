// Renders scripts/og/default.html to public/images/og-default.png at 1200×630.
// Not part of the build: run manually after editing the template.
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto('file://' + path.join(__dirname, 'default.html'));
  await page.evaluate(() => document.fonts.ready);
  const out = path.join(__dirname, '..', '..', 'public', 'images', 'og-default.png');
  await page.screenshot({ path: out });
  await browser.close();
  console.log('Wrote', out);
})();
