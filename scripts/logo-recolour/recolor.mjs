// Recolours the owner's PokeCap artwork without redrawing it: every letter,
// outline, gloss streak and edge stays exactly where it is; only the colours change.
// Each pixel is read as a mix of its letter's fill, the white gloss and the
// outline (by its lightness), and the same mix is rebuilt from new colours.
import sharp from "sharp";
import { oklab, rgb, hex2 } from "./col.mjs";

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const WHITE = oklab([255, 255, 255]);

async function load(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const lab = new Array(W * H);
  for (let i = 0; i < W * H; i++) lab[i] = oklab([data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]);
  return { data, W, H, lab };
}
const chroma = (p) => Math.hypot(p[1], p[2]);
const median = (arr, k) => { const v = arr.map((p) => p[k]).sort((a, b) => a - b); return v[Math.floor(v.length / 2)]; };
const med3 = (arr) => [0, 1, 2].map((k) => median(arr, k));

/** Spread labels from seed pixels to every pixel in `mask`, nearest first. */
function grow(W, H, label, mask) {
  let frontier = [];
  for (let i = 0; i < W * H; i++) if (label[i] >= 0) frontier.push(i);
  while (frontier.length) {
    const next = [];
    for (const i of frontier) {
      const x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (j >= 0 && j < W * H && mask[j] && label[j] < 0) { label[j] = label[i]; next.push(j); }
      }
    }
    frontier = next;
  }
}

/** Components of pixels where pred is true. */
function components(W, H, pred) {
  const comp = new Int32Array(W * H).fill(-1);
  const list = [];
  for (let s = 0; s < W * H; s++) {
    if (comp[s] >= 0 || !pred(s)) continue;
    const id = list.length; const px = [s]; comp[s] = id;
    for (let k = 0; k < px.length; k++) {
      const i = px[k], x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (j >= 0 && j < W * H && comp[j] < 0 && pred(j)) { comp[j] = id; px.push(j); }
      }
    }
    list.push(px);
  }
  return { comp, list };
}

function rebuild(img, label, models, keep, pocket = null) {
  const { data, W, H, lab } = img;
  const out = Buffer.from(data);
  for (let i = 0; i < W * H; i++) {
    if (data[i * 4 + 3] === 0) continue;
    if (keep[i] && pocket) {
      // A counter: keep its pale backdrop, recolour only the outline mixed into its rim.
      const p = lab[i];
      const s = Math.max(0, Math.min(1, (pocket.B[0] - 0.02 - p[0]) / (pocket.B[0] - 0.02 - pocket.O[0])));
      const base = pocket.Bn ?? pocket.B;
      if (s > 0 || pocket.Bn) { const c = rgb(mix(base, pocket.On, s)); out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; }
      continue;
    }
    if (keep[i] || label[i] < 0) continue;
    const m = models[label[i]];
    const p = lab[i];
    let q;
    // A small band around the fill's own lightness is read as plain fill, so the
    // faint paper texture of very pale letters does not turn into speckles.
    const dz = 0.035;
    if (p[0] > m.B[0] + dz) q = mix(m.Bn, WHITE, Math.min(1, (1.6 * (p[0] - m.B[0] - dz)) / (0.995 - m.B[0] - dz)));
    else if (p[0] < m.B[0] - dz) q = mix(m.Bn, m.On, Math.min(1, (m.B[0] - dz - p[0]) / (0.8 * (m.B[0] - dz - m.O[0])))); // the outline's own texture flattens to one even colour
    else q = m.Bn;
    const c = rgb(q);
    out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2];
  }
  return out;
}

// Letters of the cut-out wordmark (889 x 276): x window and today's fill.
const LETTERS = [
  { x: [20, 146], fill: [161, 246, 248] },
  { x: [146, 275], fill: [133, 210, 249] },
  { x: [272, 399], fill: [190, 170, 127] },
  { x: [394, 502], fill: [62, 181, 206] },
  { x: [497, 625], fill: [200, 170, 120] },
  { x: [612, 736], fill: [170, 240, 245] },
  { x: [734, 870], fill: [1, 152, 150] },
];

let wordmarkCache = null;
async function analyseWordmark(file) {
  const img = await load(file);
  const { data, W, H, lab } = img;
  const opaque = (i) => data[i * 4 + 3] > 0;
  // Counters: enclosed pale, greyish pockets (the old background showing through). Leave them alone.
  const { list } = components(W, H, (i) => opaque(i) && lab[i][0] > 0.55);
  const keep = new Uint8Array(W * H);
  for (const px of list) {
    if (px.length > 3000) continue;
    const c = px.reduce((s, i) => s + chroma(lab[i]), 0) / px.length;
    if (c < 0.04) for (const i of px) keep[i] = 1;
  }
  // Seeds: confident fill pixels of each letter.
  const label = new Int32Array(W * H).fill(-1);
  const bases = LETTERS.map((l) => oklab(l.fill));
  for (let i = 0; i < W * H; i++) {
    if (!opaque(i) || keep[i] || data[i * 4 + 3] < 250) continue;
    const x = i % W, p = lab[i];
    let best = -1, bd = 0.035;
    LETTERS.forEach((l, k) => {
      if (x < l.x[0] || x > l.x[1]) return;
      const d = Math.hypot(p[0] - bases[k][0], p[1] - bases[k][1], p[2] - bases[k][2]);
      if (d < bd) { bd = d; best = k; }
    });
    label[i] = best;
  }
  const seeds = LETTERS.map(() => []);
  for (let i = 0; i < W * H; i++) if (label[i] >= 0) seeds[label[i]].push(lab[i]);
  const mask = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) mask[i] = opaque(i) && !keep[i] ? 1 : 0;
  grow(W, H, label, mask);
  // The odd stray pixel not joined to any letter takes the letter at its x.
  for (let i = 0; i < W * H; i++) {
    if (!mask[i] || label[i] >= 0) continue;
    const x = i % W;
    label[i] = Math.max(0, LETTERS.findIndex((l) => x >= l.x[0] && x <= l.x[1]));
  }
  // Each letter's own fill and outline as drawn today.
  const B = seeds.map(med3);
  const O = LETTERS.map((_, k) => {
    const dark = [];
    for (let i = 0; i < W * H; i++) if (label[i] === k && lab[i][0] < 0.5 && data[i * 4 + 3] > 250) dark.push(lab[i]);
    return med3(dark);
  });
  return { img, label, keep, B, O };
}

export async function recolorWordmark(file, palette, outFile) {
  wordmarkCache ??= await analyseWordmark(file);
  const { img, label, keep, B, O } = wordmarkCache;
  const models = B.map((b, k) => ({ B: b, O: O[k], Bn: oklab(hex2(palette.fills[k])), On: oklab(hex2(palette.outline)) }));
  const pocketPx = [];
  for (let i = 0; i < img.W * img.H; i++) if (keep[i] && img.lab[i][0] > 0.8) pocketPx.push(img.lab[i]);
  const pocket = { B: med3(pocketPx), O: med3(O), On: oklab(hex2(palette.outline)), Bn: palette.backdrop ? oklab(hex2(palette.backdrop)) : null };
  const out = rebuild(img, label, models, keep, pocket);
  await sharp(out, { raw: { width: img.W, height: img.H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(outFile);
  return { B, O };
}

/** The round app icon: recolour the P (and optionally the ring) and keep the backdrop. */
export async function recolorIcon(file, palette, outFile) {
  const img = await load(file);
  const { data, W, H, lab } = img;
  const cx = W / 2, cy = H / 2;
  const r = (i) => Math.hypot((i % W) - cx, Math.floor(i / W) - cy);
  // Backdrop: flood from just inside the ring over gently changing pale pixels.
  const label = new Int32Array(W * H).fill(-1);
  const bg = new Uint8Array(W * H);
  const st = [];
  for (let i = 0; i < W * H; i++) if (Math.abs(r(i) - W * 0.41) < 1 && lab[i][0] > 0.85) { bg[i] = 1; st.push(i); }
  while (st.length) {
    const i = st.pop(), x = i % W;
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
      if (j < 0 || j >= W * H || bg[j] || r(j) > W * 0.43) continue;
      const d = Math.hypot(lab[j][0] - lab[i][0], lab[j][1] - lab[i][1], lab[j][2] - lab[i][2]);
      if (d < 0.02 && lab[j][0] > 0.8) { bg[j] = 1; st.push(j); }
    }
  }
  const pmask = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) pmask[i] = !bg[i] && r(i) < W * 0.42 ? 1 : 0;
  const fillB = oklab([166, 244, 251]);
  const fills = [], darks = [];
  for (let i = 0; i < W * H; i++) {
    if (!pmask[i]) continue;
    const d = Math.hypot(...lab[i].map((v, k) => v - fillB[k]));
    if (d < 0.05) { label[i] = 0; fills.push(lab[i]); }
    if (lab[i][0] < 0.55) darks.push(lab[i]);
  }
  grow(W, H, label, pmask);
  const models = [{ B: med3(fills), O: med3(darks), Bn: oklab(hex2(palette.fills[0])), On: oklab(hex2(palette.outline)) }];
  const keep = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) keep[i] = pmask[i] ? 0 : 1;
  const out = rebuild(img, label, models, keep);
  if (palette.backdrop) {
    // Ring and backdrop: read each pixel as a mix of backdrop and ring by lightness.
    const bgL = 0.93, ringL = 0.33;
    const Bk = oklab(hex2(palette.backdrop)), Rg = oklab(hex2(palette.ring ?? palette.outline));
    for (let i = 0; i < W * H; i++) {
      if (pmask[i] || data[i * 4 + 3] === 0) continue;
      const t = Math.max(0, Math.min(1, (bgL - lab[i][0]) / (bgL - ringL)));
      const c = rgb(mix(Bk, Rg, t));
      out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2];
    }
  }
  await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9 }).toFile(outFile);
}
