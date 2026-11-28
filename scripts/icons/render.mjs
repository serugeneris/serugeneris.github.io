// Renders public/icon.svg into the PNG/ICO favicon set.
// Not part of the build: run `npm run icons` after editing the SVG.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const publicDir = path.join(process.cwd(), 'public');
const svg = readFileSync(path.join(publicDir, 'icon.svg'));
const render = (size) => sharp(svg, { density: 72 * (size / 32) * 2 }).resize(size, size);

await render(192).png().toFile(path.join(publicDir, 'icon-192.png'));
await render(512).png().toFile(path.join(publicDir, 'icon-512.png'));
// iOS ignores transparency and rounds the corners itself, so flatten onto the paper colour.
await render(180).flatten({ background: '#f7f1de' }).png().toFile(path.join(publicDir, 'apple-touch-icon.png'));

// favicon.ico with 16/32/48 px frames, for browsers and crawlers that only ask for /favicon.ico.
const tmp = mkdtempSync(path.join(tmpdir(), 'icons-'));
const frames = [];
for (const size of [16, 32, 48]) {
  const file = path.join(tmp, `${size}.png`);
  await render(size).png().toFile(file);
  frames.push(file);
}
execFileSync('convert', [...frames, path.join(publicDir, 'favicon.ico')]); // ImageMagick
rmSync(tmp, { recursive: true });
console.log('Wrote favicon.ico, icon-192.png, icon-512.png, apple-touch-icon.png');
