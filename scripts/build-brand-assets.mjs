// Builds the transparent wordmark, app icons and the social card from the
// owner's source logo (assets/brand/logo-source.jpg).
// Run with: node scripts/build-brand-assets.mjs
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";

const SRC = "assets/brand/logo-source.jpg";
const OUT = "public/brand";
await mkdir(OUT, { recursive: true });

const { data, info } = await sharp(SRC).raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H, channels: C } = info;
const px = (i) => [data[i * C], data[i * C + 1], data[i * C + 2]];

// 1. Flood-fill the smooth gradient background inwards from the image border.
//    The fill follows gentle colour changes and stops at the letters' outlines.
const STEP = 9;
const bg = new Uint8Array(W * H);
const queue = new Int32Array(W * H);
let head = 0;
let tail = 0;
const push = (i) => {
  if (!bg[i]) {
    bg[i] = 1;
    queue[tail++] = i;
  }
};
for (let x = 0; x < W; x++) {
  push(x);
  push((H - 1) * W + x);
}
for (let y = 0; y < H; y++) {
  push(y * W);
  push(y * W + W - 1);
}
while (head < tail) {
  const i = queue[head++];
  const [r, g, b] = px(i);
  const x = i % W;
  const y = (i - x) / W;
  const neighbours = [];
  if (x > 0) neighbours.push(i - 1);
  if (x < W - 1) neighbours.push(i + 1);
  if (y > 0) neighbours.push(i - W);
  if (y < H - 1) neighbours.push(i + W);
  for (const n of neighbours) {
    if (bg[n]) continue;
    const [nr, ng, nb] = px(n);
    if (Math.abs(nr - r) + Math.abs(ng - g) + Math.abs(nb - b) <= STEP) push(n);
  }
}

// 2. Keep only the largest foreground blob (drops stray specks in the source).
const label = new Int32Array(W * H);
let best = 0;
let bestSize = 0;
let current = 0;
for (let s = 0; s < W * H; s++) {
  if (bg[s] || label[s]) continue;
  current++;
  let size = 0;
  head = 0;
  tail = 0;
  queue[tail++] = s;
  label[s] = current;
  while (head < tail) {
    const i = queue[head++];
    size++;
    const x = i % W;
    const y = (i - x) / W;
    for (const n of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) {
      if (n >= 0 && !bg[n] && !label[n]) {
        label[n] = current;
        queue[tail++] = n;
      }
    }
  }
  if (size > bestSize) {
    bestSize = size;
    best = current;
  }
}

let minX = W, minY = H, maxX = 0, maxY = 0;
const alpha = Buffer.alloc(W * H);
for (let i = 0; i < W * H; i++) {
  if (label[i] === best) {
    alpha[i] = 255;
    const x = i % W;
    const y = (i - x) / W;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
}

// 3. Soften the mask edge slightly, then cut the wordmark out.
const softAlpha = Buffer.alloc(W * H);
{
  // Erode by one pixel (drops the light fringe), then a 3x3 box blur.
  const eroded = Buffer.alloc(W * H);
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      eroded[i] = alpha[i] && alpha[i - 1] && alpha[i + 1] && alpha[i - W] && alpha[i + W] ? 255 : 0;
    }
  }
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += eroded[(y + dy) * W + x + dx];
      softAlpha[y * W + x] = Math.round(sum / 9);
    }
  }
}

const pad = 10;
const box = {
  left: Math.max(0, minX - pad),
  top: Math.max(0, minY - pad),
  width: Math.min(W, maxX + pad) - Math.max(0, minX - pad),
  height: Math.min(H, maxY + pad) - Math.max(0, minY - pad),
};

// Compose RGBA by hand so the result does not depend on sharp channel helpers.
const rgba = Buffer.alloc(box.width * box.height * 4);
for (let y = 0; y < box.height; y++) {
  for (let x = 0; x < box.width; x++) {
    const src = (y + box.top) * W + (x + box.left);
    const dst = (y * box.width + x) * 4;
    rgba[dst] = data[src * C];
    rgba[dst + 1] = data[src * C + 1];
    rgba[dst + 2] = data[src * C + 2];
    rgba[dst + 3] = softAlpha[src];
  }
}
const cut = await sharp(rgba, { raw: { width: box.width, height: box.height, channels: 4 } })
  .png()
  .toBuffer();

await sharp(cut).png({ compressionLevel: 9 }).toFile(`${OUT}/pokecap-wordmark.png`);
await sharp(cut).webp({ quality: 92, alphaQuality: 100 }).toFile(`${OUT}/pokecap-wordmark.webp`);
console.log("wordmark", box);

// 4. App icons and the browser-tab favicon: the logo's leading "P" on a round
//    bottle-cap badge in the logo's own sky-to-butter gradient.
//
//    In the artwork the "O" sits on top of the "P" and hides part of its
//    outline, so the letter cannot simply be cropped out. Instead: find the
//    P's light aqua fill, then draw a fresh outline of the same thickness and
//    colour all the way round it.
const letterP = await (async () => {
  const REGION = 175; // the P's fill ends about 140 pixels into the cut-out wordmark
  const w = REGION;
  const h = box.height;
  const at = (x, y) => (y * box.width + x) * 4;
  const isFill = (x, y) => {
    const i = at(x, y);
    const [r, g, b, a] = [rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]];
    // Light aqua, including the white gloss streak; not the mid blue of the "O".
    return a > 128 && g > 205 && b > 215 && r > 135;
  };

  // The fill is the blob of fill-coloured pixels connected to the P's stem.
  const fill = new Uint8Array(w * h);
  const stack = [];
  for (let y = 0; y < h && stack.length === 0; y++) if (isFill(40, y)) stack.push([40, y]);
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h || fill[y * w + x] || !isFill(x, y)) continue;
    fill[y * w + x] = 1;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }

  // Outline: every pixel within OUTLINE of the fill. That also closes the small counter of the P.
  const OUTLINE = 10;
  const PAD = OUTLINE + 2;
  const ow = w + PAD * 2;
  const oh = h + PAD * 2;
  const outline = new Uint8Array(ow * oh);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!fill[y * w + x]) continue;
      for (let dy = -OUTLINE; dy <= OUTLINE; dy++) {
        for (let dx = -OUTLINE; dx <= OUTLINE; dx++) {
          if (dx * dx + dy * dy <= OUTLINE * OUTLINE) outline[(y + PAD + dy) * ow + x + PAD + dx] = 1;
        }
      }
    }
  }

  // Paint: the outline colour sampled from the logo, then the original fill pixels on top.
  const OUTLINE_RGB = [122, 92, 78];
  const out = Buffer.alloc(ow * oh * 4);
  for (let y = 0; y < oh; y++) {
    for (let x = 0; x < ow; x++) {
      const o = (y * ow + x) * 4;
      if (!outline[y * ow + x]) continue;
      const sx = x - PAD;
      const sy = y - PAD;
      const inside = sx >= 0 && sy >= 0 && sx < w && sy < h && fill[sy * w + sx];
      const src = inside ? at(sx, sy) : -1;
      out[o] = inside ? rgba[src] : OUTLINE_RGB[0];
      out[o + 1] = inside ? rgba[src + 1] : OUTLINE_RGB[1];
      out[o + 2] = inside ? rgba[src + 2] : OUTLINE_RGB[2];
      out[o + 3] = 255;
    }
  }
  // Enlarge first, then trim, so the edges are smoothed once at a generous size.
  const big = await sharp(out, { raw: { width: ow, height: oh, channels: 4 } })
    .resize({ width: ow * 4, kernel: "cubic" })
    // A median filter rounds off the stair-steps the enlargement leaves on flat-coloured art.
    .median(13)
    .blur(1)
    .png()
    .toBuffer();
  return sharp(big).trim().png().toBuffer();
})();

async function badge(size, { round }) {
  // A full-bleed square for the phone home screen (the phone rounds it), a circle everywhere else.
  const r = size / 2;
  const ring = Math.max(1, Math.round(size * 0.055));
  const shape = round
    ? `<circle cx="${r}" cy="${r}" r="${r - ring / 2}" fill="url(#g)" stroke="#123b3b" stroke-width="${ring}"/>`
    : `<rect width="${size}" height="${size}" fill="url(#g)"/>`;
  const base = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#bfe8fa"/><stop offset="0.6" stop-color="#eef7e4"/><stop offset="1" stop-color="#ffe98f"/>
    </linearGradient></defs>${shape}</svg>`);
  const letter = await sharp(letterP)
    .resize({ height: Math.round(size * (round ? 0.66 : 0.7)), fit: "inside" })
    .png()
    .toBuffer();
  return sharp(base).composite([{ input: letter, gravity: "center" }]).png({ compressionLevel: 9 }).toBuffer();
}

await sharp(await badge(512, { round: true })).toFile(`${OUT}/icon-512.png`);
await sharp(await badge(192, { round: true })).toFile(`${OUT}/icon-192.png`);
await sharp(await badge(512, { round: false })).toFile(`${OUT}/icon-maskable-512.png`);
await sharp(await badge(180, { round: false })).flatten({ background: "#eef7e4" }).toFile("src/app/apple-icon.png");
await sharp(await badge(96, { round: true })).toFile("src/app/icon.png");

// favicon.ico for older browsers and bookmarks: a small container holding PNG images.
{
  const sizes = [16, 32, 48];
  const images = await Promise.all(sizes.map((size) => badge(size, { round: true })));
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

// 5. Social sharing card (1200x630).
const card = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#cfeef9"/><stop offset="0.55" stop-color="#eef7e4"/><stop offset="1" stop-color="#fff3b8"/>
  </linearGradient></defs>
  <rect width="1200" height="630" fill="url(#g)"/>
</svg>`);
const wordmarkLarge = await sharp(cut).resize({ width: 940 }).png().toBuffer();
const cardBase = await sharp(card).resize(1200, 630).png().toBuffer();
await sharp(cardBase)
  .composite([{ input: wordmarkLarge, gravity: "center" }])
  .png()
  .toFile("src/app/opengraph-image.png");
console.log("done");
