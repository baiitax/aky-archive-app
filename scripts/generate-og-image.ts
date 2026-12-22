/**
 * Generates the social-platform-safe Open Graph master preview image for AKY Archive.
 *
 * Source: public/images/hero/slide-1-aky-archive.jpg (2720x1530, exact 16:9 official hero artwork with
 * baked-in "AKY Archive" serif text on the left and Governor Abba Kabir Yusuf's red cap, face and raised
 * hands on the right). The source hero JPG is NEVER modified or overwritten.
 *
 * Framing: `contain` into 1200x630 with `#062417` (rgb(6,36,23)) deep forest side fill (~40px left & right
 * bars that blend with the artwork's dark emerald backdrop) — so 100% of the artwork, red cap/face and
 * left "AKY Archive" typography are preserved with zero cropping.
 *
 * Output: public/images/og/aky-archive-og.jpg — progressive JPEG (mozjpeg), 1200x630, < 280,000 bytes.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

async function main() {
  const cwd = process.cwd();
  const heroPath = path.join(cwd, 'public/images/hero/slide-1-aky-archive.jpg');
  const ogDir = path.join(cwd, 'public/images/og');
  const ogPath = path.join(ogDir, 'aky-archive-og.jpg');

  if (!fs.existsSync(heroPath)) {
    throw new Error(`Primary hero image not found at ${heroPath}`);
  }

  fs.mkdirSync(ogDir, { recursive: true });

  // Start at quality 84 and step down ONLY while the encoded output is >= 280,000 bytes (< 280 KB budget).
  const candidateQualities = [84, 80, 76, 72, 68];
  let chosen: { quality: number; buffer: Buffer } | null = null;

  for (const quality of candidateQualities) {
    const buffer = await sharp(heroPath)
      .resize(1200, 630, {
        fit: 'contain',
        background: { r: 6, g: 36, b: 23 },
      })
      .jpeg({ quality, progressive: true, mozjpeg: true })
      .toBuffer();

    if (buffer.length < 280_000) {
      chosen = { quality, buffer };
      break;
    }
  }

  if (!chosen) {
    throw new Error('Could not fit OG JPEG under the 280,000-byte budget even at quality 68.');
  }

  const meta = await sharp(chosen.buffer).metadata();
  if (meta.format !== 'jpeg' || meta.width !== 1200 || meta.height !== 630) {
    throw new Error(`Unexpected OG metadata: ${JSON.stringify({ format: meta.format, width: meta.width, height: meta.height })}`);
  }
  if (chosen.buffer.length >= 280_000) {
    throw new Error(`OG JPEG exceeds 280,000 bytes: ${chosen.buffer.length}`);
  }

  fs.writeFileSync(ogPath, chosen.buffer);

  const progressive = chosen.buffer.slice(0, 4096).includes(Buffer.from([0xff, 0xc2]));
  if (!progressive) {
    throw new Error('Encoded OG JPEG is not progressive (SOF2 marker missing).');
  }

  console.log(
    JSON.stringify(
      {
        path: 'public/images/og/aky-archive-og.jpg',
        fit: 'contain',
        background: 'rgb(6,36,23) / #062417',
        format: meta.format,
        width: meta.width,
        height: meta.height,
        quality: chosen.quality,
        progressive,
        bytes: chosen.buffer.length,
        kilobytes: Number((chosen.buffer.length / 1000).toFixed(1)),
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
