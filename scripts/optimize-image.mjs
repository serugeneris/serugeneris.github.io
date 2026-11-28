// Converts images to WebP for use in posts: max 1600px wide, quality 80.
// Usage: npm run optimize-image -- public/images/foo.png [more files...]
// Writes foo.webp next to each input; delete the original and point the post at the .webp.
import path from 'node:path';
import sharp from 'sharp';

const MAX_WIDTH = 1600;
const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('Usage: npm run optimize-image -- <image> [more images...]');
  process.exit(1);
}

for (const file of files) {
  const out = path.join(path.dirname(file), `${path.parse(file).name}.webp`);
  if (path.resolve(out) === path.resolve(file)) {
    console.error(`Skipping ${file}: already WebP`);
    continue;
  }
  const info = await sharp(file)
    .rotate() // apply EXIF orientation
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(out);
  console.log(`${file} -> ${out} (${info.width}×${info.height}, ${Math.round(info.size / 1024)} KB)`);
}
