// Builds the transparent wordmark, app icons and the social card from the
// owner's source logo (assets/brand/logo-source.jpg).
// Run with: node scripts/build-brand-assets.mjs
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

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

// 4. App icons: the leading "P" on the logo's own sky-to-butter gradient.
const icon = sharp(SRC).extract({ left: 22, top: 392, width: 250, height: 250 });
await icon.clone().resize(512, 512).png().toFile(`${OUT}/icon-512.png`);
await icon.clone().resize(192, 192).png().toFile(`${OUT}/icon-192.png`);
await icon.clone().resize(180, 180).png().toFile("src/app/apple-icon.png");
await icon.clone().resize(64, 64).png().toFile("src/app/icon.png");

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
