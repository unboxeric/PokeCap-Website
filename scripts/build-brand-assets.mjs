// Builds the site's wordmark and every app icon from the recoloured logo
// (Pistachio, Frost and Iced Denim with a deep denim outline).
// Run with: npm run brand:assets
//
// The source files are the chosen recolour of the owner's artwork, made by
// the logo recolour script (scripts/logo-recolour/ on the logo branch):
//
//   assets/brand/logo-pistachio-denim/4-three-colour/pokecap-wordmark.png  889 x 276, transparent
//   assets/brand/logo-pistachio-denim/4-three-colour/pokecap-wordmark.webp the same, as WebP
//   assets/brand/logo-pistachio-denim/4-three-colour/icon-512.png          the round "P" badge
//
// assets/brand/logo-source.jpg is the owner's original artwork in the OLD
// colours. This script no longer reads it: cutting the wordmark out of it
// again would put the old teal and caramel logo back on the site.
//
// The social share pictures are not made here: they are drawn from code by
// src/lib/seo/share-image.tsx.
import sharp from "sharp";
import { copyFile, mkdir, writeFile } from "node:fs/promises";

const SOURCE = "assets/brand/logo-pistachio-denim/4-three-colour";
const OUT = "public/brand";

/** The logo's colours (see the table in src/app/globals.css). */
const FROST = "#e6f1fa";

await mkdir(OUT, { recursive: true });

// 1. The wordmark is used as it is: same size and shape as before, so the
//    Logo component (src/components/brand/logo.tsx) needs no change.
await copyFile(`${SOURCE}/pokecap-wordmark.png`, `${OUT}/pokecap-wordmark.png`);
await copyFile(`${SOURCE}/pokecap-wordmark.webp`, `${OUT}/pokecap-wordmark.webp`);

// 2. App icons: the P on a Frost disc with a deep denim ring.
const ICON = `${SOURCE}/icon-512.png`;

/** The round badge at any size, with its transparent corners. */
const round = (size) => sharp(ICON).resize(size, size, { kernel: "lanczos3" }).png({ compressionLevel: 9 }).toBuffer();

/**
 * The badge on a full square of Frost, for places that need a square with no
 * transparency. `scale` is how much of the square the badge's diameter fills.
 */
async function square(size, scale) {
  const badge = await sharp(ICON)
    .resize(Math.round(size * scale), Math.round(size * scale), { kernel: "lanczos3" })
    .png()
    .toBuffer();
  const composed = await sharp({ create: { width: size, height: size, channels: 3, background: FROST } })
    .composite([{ input: badge, gravity: "center" }])
    .png()
    .toBuffer();
  // sharp composites last, so the alpha channel is dropped in a second pass.
  return sharp(composed).flatten({ background: FROST }).removeAlpha().png({ compressionLevel: 9 }).toBuffer();
}

await copyFile(ICON, `${OUT}/icon-512.png`);
await writeFile(`${OUT}/icon-192.png`, await round(192));
await writeFile("src/app/icon.png", await round(96));
// Apple draws its own rounded corners and shows black behind transparency,
// so the badge fills the square edge to edge and the corners are Frost.
await writeFile("src/app/apple-icon.png", await square(180, 1));
// Android may cut a maskable icon to any shape inside the central 80% circle,
// so the badge (78% across) sits inside that safe zone on full-bleed Frost.
await writeFile(`${OUT}/icon-maskable-512.png`, await square(512, 0.78));

// 3. favicon.ico for older browsers and bookmarks: a small container holding PNG images.
{
  const sizes = [16, 32, 48];
  const images = await Promise.all(sizes.map((size) => round(size)));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  sizes.forEach((size, n) => {
    const at = 6 + 16 * n;
    header.writeUInt8(size, at);
    header.writeUInt8(size, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(images[n].length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += images[n].length;
  });
  await writeFile("src/app/favicon.ico", Buffer.concat([header, ...images]));
}

console.log("done");
