// Builds the PokeCap logo options as clean vector SVG (letters converted to
// outlines, every outline and backing computed as real geometry, so the files
// open the same in any app), plus transparent PNG/WebP wordmarks and app icons.
// Usage: node build-logos.mjs <outDir>
import opentype from "opentype.js";
import sharp from "sharp";
import ClipperLib from "clipper-lib";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";

const OUT = process.argv[2] ?? "out";
mkdirSync(OUT, { recursive: true });

// Brand tokens (src/app/globals.css on the site branch).
export const T = {
  sky: "#d4eefb", mist: "#e6f7f1", butter: "#fff3bf",
  aqua: "#a6f4fb", bluebell: "#82d7fe", lagoon: "#25b6d3", teal: "#019796", tealDeep: "#017574",
  caramel: "#cdab72", caramelDeep: "#8a6a36",
  pine: "#1f5c5c", ink: "#123b3b", cocoa: "#7a4f3d",
  paper: "#fffdf4", cream: "#fff8dc", foam: "#f1fbfd",
};

const FONT_FILES = {
  bagel: "@fontsource/bagel-fat-one/files/bagel-fat-one-latin-400-normal.woff",
  dynapuff: "@fontsource/dynapuff/files/dynapuff-latin-700-normal.woff",
  fredoka: "@fontsource/fredoka/files/fredoka-latin-700-normal.woff",
};
const fonts = {};
for (const [k, f] of Object.entries(FONT_FILES)) {
  const b = readFileSync("node_modules/" + f);
  fonts[k] = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}

// The logo's letter colours and outlines, in order (the same as PuffText on the site).
const SEQ = [T.aqua, T.bluebell, T.caramel, T.lagoon, T.caramel, T.aqua, T.teal];
const SEQ_OUTLINE = [T.cocoa, T.cocoa, T.cocoa, T.pine, T.pine, T.pine, T.pine];
const TILTS = [-3, 2, -1.5, 2.5, -2, 1.5, -2.5];
const BOUNCE = [0, -3, 1, -2, 2, -2, 1];

const f2 = (n) => +n.toFixed(2);

// ---------------------------------------------------------- geometry ------
const I = [1, 0, 0, 1, 0, 0];
const mul = (m, n) => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
const tr = (x, y) => [1, 0, 0, 1, x, y];
const rot = (deg, cx = 0, cy = 0) => {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return mul(tr(cx, cy), mul([c, s, -s, c, 0, 0], tr(-cx, -cy)));
};
const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

function mapCmds(cmds, f) {
  return cmds.map((c) => {
    const o = { type: c.type };
    for (const [kx, ky] of [["x", "y"], ["x1", "y1"], ["x2", "y2"]]) {
      if (c[kx] !== undefined) [o[kx], o[ky]] = f(c[kx], c[ky]);
    }
    return o;
  });
}
const xform = (cmds, m) => mapCmds(cmds, (x, y) => apply(m, x, y));

function toD(cmds) {
  return cmds.map((c) => {
    if (c.type === "M" || c.type === "L") return `${c.type}${f2(c.x)} ${f2(c.y)}`;
    if (c.type === "Q") return `Q${f2(c.x1)} ${f2(c.y1)} ${f2(c.x)} ${f2(c.y)}`;
    if (c.type === "C") return `C${f2(c.x1)} ${f2(c.y1)} ${f2(c.x2)} ${f2(c.y2)} ${f2(c.x)} ${f2(c.y)}`;
    return "Z";
  }).join("");
}

/** Bezier outlines to polygons (one ring per contour). */
function flatten(cmds, steps = 14) {
  const rings = [];
  let ring = [], px = 0, py = 0;
  for (const c of cmds) {
    if (c.type === "M") { if (ring.length > 2) rings.push(ring); ring = [[c.x, c.y]]; px = c.x; py = c.y; }
    else if (c.type === "L") { ring.push([c.x, c.y]); px = c.x; py = c.y; }
    else if (c.type === "Q") {
      for (let i = 1; i <= steps; i++) { const t = i / steps, u = 1 - t; ring.push([u * u * px + 2 * u * t * c.x1 + t * t * c.x, u * u * py + 2 * u * t * c.y1 + t * t * c.y]); }
      px = c.x; py = c.y;
    } else if (c.type === "C") {
      for (let i = 1; i <= steps; i++) { const t = i / steps, u = 1 - t; ring.push([u * u * u * px + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t * t * t * c.x, u * u * u * py + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t * t * t * c.y]); }
      px = c.x; py = c.y;
    } else if (c.type === "Z") { if (ring.length > 2) rings.push(ring); ring = []; }
  }
  if (ring.length > 2) rings.push(ring);
  return rings;
}

const S = 100; // Clipper works in integers.
const toClip = (rings) => rings.map((r) => r.map(([x, y]) => ({ X: Math.round(x * S), Y: Math.round(y * S) })));
const fromClip = (paths) => paths.map((p) => p.map((q) => [q.X / S, q.Y / S]));
function clip(type, subj, clipRings = []) {
  const c = new ClipperLib.Clipper();
  c.AddPaths(toClip(subj), ClipperLib.PolyType.ptSubject, true);
  if (clipRings.length) c.AddPaths(toClip(clipRings), ClipperLib.PolyType.ptClip, true);
  const sol = new ClipperLib.Paths();
  c.Execute(type, sol, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
  return fromClip(sol);
}
const union = (rings) => clip(ClipperLib.ClipType.ctUnion, rings);
const difference = (a, b) => clip(ClipperLib.ClipType.ctDifference, a, b);
function offset(rings, delta) {
  const co = new ClipperLib.ClipperOffset(2, 0.08 * S);
  co.AddPaths(toClip(union(rings)), ClipperLib.JoinType.jtRound, ClipperLib.EndType.etClosedPolygon);
  const out = new ClipperLib.Paths();
  co.Execute(out, delta * S);
  return fromClip(out);
}
const area = (r) => r.reduce((s, [x, y], i) => { const [x2, y2] = r[(i + 1) % r.length]; return s + x * y2 - x2 * y; }, 0) / 2;
/** Drop the holes, keeping only outer contours (a sticker backing has no holes). */
function solid(rings) {
  if (!rings.length) return rings;
  const big = rings.reduce((a, b) => (Math.abs(area(a)) > Math.abs(area(b)) ? a : b));
  return rings.filter((r) => Math.sign(area(r)) === Math.sign(area(big)));
}
const ringsD = (rings) => rings.map((r) => "M" + r.map(([x, y]) => `${f2(x)} ${f2(y)}`).join("L") + "Z").join("");
const shift = (rings, dx, dy) => rings.map((r) => r.map(([x, y]) => [x + dx, y + dy]));
function bbox(rings) {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const r of rings) for (const [x, y] of r) { x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y); }
  return { x1, y1, x2, y2, w: x2 - x1, h: y2 - y1, cx: (x1 + x2) / 2, cy: (y1 + y2) / 2 };
}

// ----------------------------------------------------------- letters ------
/** Lay out a word. sx condenses the letters (applied to the outlines before any stroke). */
function layout(fontKey, text, size, tracking, sx = 1) {
  const font = fonts[fontKey];
  const k = size / font.unitsPerEm;
  const gs = font.stringToGlyphs(text);
  let x = 0;
  return gs.map((g, i) => {
    const x0 = x;
    const cmds = mapCmds(g.getPath(0, 0, size).commands, (px, py) => [x0 + px * sx, py]);
    let adv = g.advanceWidth * k;
    if (i < gs.length - 1) adv += font.getKerningValue(g, gs[i + 1]) * k;
    x += adv * sx + tracking;
    return cmds;
  });
}

/**
 * Place each letter (tilt and bounce around its own centre, then a transform
 * for the whole word) and bake that into the outline data.
 */
function place(glyphCmds, { tilts = [], bounce = [], word = I } = {}) {
  return glyphCmds.map((cmds, i) => {
    const b = bbox(flatten(cmds));
    const m = mul(word, mul(tr(0, bounce[i] ?? 0), rot(tilts[i] ?? 0, b.cx, b.cy)));
    const placed = xform(cmds, m);
    const rings = flatten(placed);
    return { cmds: placed, d: toD(placed), rings, bb: bbox(rings) };
  });
}

function mix(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

let uid = 0;
/**
 * One puffy letter: its outline (the letter grown by ow, as real geometry),
 * the fill, and a gloss streak along its upper-right edge with soft ends.
 */
function letter(L, o) {
  const id = `${o.prefix ?? "l"}${uid++}`;
  const { fill, outline, ow, gloss = true, jelly = false, dot = false } = o;
  const defs = [];
  let paint = fill;
  if (jelly) {
    defs.push(`<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(fill, "#ffffff", 0.6)}"/><stop offset="0.5" stop-color="${fill}"/><stop offset="1" stop-color="${mix(fill, T.ink, 0.2)}"/></linearGradient>`);
    paint = `url(#${id}g)`;
  }
  const outlineRings = offset(L.rings, ow);
  let body = `<path d="${ringsD(outlineRings)}" fill="${outline}"/><path d="${L.d}" fill="${paint}"/>`;
  if (gloss) {
    const gi = o.glossInset ?? ow * 0.5; // gap between the outline and the streak
    const gw = o.glossWidth ?? ow * 0.8; // streak thickness
    const k = gi + gw;
    const inner = offset(L.rings, -gi);
    const crescent = difference(inner, shift(union(L.rings), -k * 0.7, k * 0.9));
    const { x1, y1, w, h } = L.bb;
    defs.push(`<radialGradient id="${id}r" cx="${f2(x1 + w * 0.8)}" cy="${f2(y1 + h * 0.18)}" r="${f2(Math.max(w, h) * 0.34)}" gradientUnits="userSpaceOnUse" gradientTransform="translate(${f2(x1 + w * 0.8)} ${f2(y1 + h * 0.18)}) scale(${f2(w / Math.max(w, h) * 1.1)} ${f2(h / Math.max(w, h))}) translate(${f2(-(x1 + w * 0.8))} ${f2(-(y1 + h * 0.18))})"><stop offset="0.3" stop-color="#fff" stop-opacity="0.95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`);
    if (crescent.length) body += `<path d="${ringsD(crescent)}" fill="url(#${id}r)"/>`;
    if (dot) {
      const r = gw * 0.5;
      // A small dot just below the streak, placed where the letter is solid.
      const solidInside = offset(L.rings, -(gi + r * 2.2));
      const target = [x1 + w * 0.84, y1 + h * 0.44];
      let best = null, bd = Infinity;
      for (const ring of solidInside) for (const [x, y] of ring) {
        const dd = (x - target[0]) ** 2 + (y - target[1]) ** 2;
        if (dd < bd) { bd = dd; best = [x, y]; }
      }
      if (best && Math.sqrt(bd) < Math.max(w, h) * 0.12) body += `<circle cx="${f2(best[0])}" cy="${f2(best[1])}" r="${f2(r)}" fill="#fff" fill-opacity="0.85"/>`;
    }
  }
  return { defs: defs.join(""), body, outlineRings };
}

/** Wrap content in an SVG trimmed to its painted area (measured by rendering it). */
async function fitSvg(defs, body, pad = 6) {
  const W = 3200, H = 1600, ox = 600, oy = 800;
  const probe = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${-ox} ${-oy} ${W} ${H}"><defs>${defs}</defs>${body}</svg>`;
  const { info } = await sharp(Buffer.from(probe)).trim({ threshold: 1, background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer({ resolveWithObject: true });
  const x = -info.trimOffsetLeft - ox - pad, y = -info.trimOffsetTop - oy - pad;
  const w = info.width + pad * 2, h = info.height + pad * 2;
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}">\n<title>PokeCap</title>\n<defs>${defs}</defs>\n${body}\n</svg>\n`,
    w, h,
  };
}

// ----------------------------------------------------------- bottle cap ---
/** The crown cap from the site (21 flutes), as a path. */
function rimPath(cx, cy, valley, crest, flutes = 21) {
  const pt = (r, a) => `${f2(cx + r * Math.cos(a))} ${f2(cy + r * Math.sin(a))}`;
  const step = (2 * Math.PI) / flutes;
  let d = `M${pt(valley, -Math.PI / 2)}`;
  for (let k = 0; k < flutes; k++) {
    const s = -Math.PI / 2 + k * step;
    d += `Q${pt(crest, s + step / 2)} ${pt(valley, s + step)}`;
  }
  return d + "Z";
}
function capBadge(cx, cy, R, { fill = T.aqua, edge = T.pine, shadow = true } = {}) {
  const valley = R * 0.86, crest = R, sw = R * 0.075;
  let s = "";
  if (shadow) s += `<path d="${rimPath(cx + R * 0.05, cy + R * 0.065, valley, crest)}" fill="${edge}" stroke="${edge}" stroke-width="${f2(sw)}" stroke-linejoin="round"/>`;
  s += `<path d="${rimPath(cx, cy, valley, crest)}" fill="${fill}" stroke="${edge}" stroke-width="${f2(sw)}" stroke-linejoin="round"/>`;
  s += `<circle cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(R * 0.72)}" fill="none" stroke="${edge}" stroke-opacity="0.2" stroke-width="${f2(sw * 0.6)}"/>`;
  return s;
}

// ------------------------------------------------------------ options -----
const SIZE = 200;
const build = (letters, styleFor) => letters.map((L, i) => letter(L, styleFor(i)));
const join = (ls, k) => ls.map((l) => l[k]).join("");

export const options = [
  {
    key: "1-classic",
    name: "Classic, refined",
    note: "Today's logo redrawn cleanly: same bubble letters, colour order, cocoa-to-pine outlines and upward tilt, with even outlines and matching gloss streaks.",
    font: "bagel",
    iconStyle: { fill: T.aqua, outline: T.cocoa, capFill: T.paper, capEdge: T.cocoa },
    build() {
      const L = place(layout("bagel", "POKECAP", SIZE, 7, 0.8), { tilts: TILTS.map((t) => t * 0.8), bounce: BOUNCE, word: rot(-5, 600, -70) });
      const ls = build(L, (i) => ({ fill: SEQ[i], outline: SEQ_OUTLINE[i], ow: 9 }));
      return { defs: join(ls, "defs"), body: join(ls, "body") };
    },
  },
  {
    key: "2-headings",
    name: "Matches the headings",
    note: "Drawn in DynaPuff, the font the site's headings and buttons already use, so the logo and the PuffText titles read as one family.",
    font: "dynapuff",
    iconStyle: { fill: T.aqua, outline: T.cocoa, capFill: T.paper, capEdge: T.pine },
    build() {
      const L = place(layout("dynapuff", "POKECAP", SIZE, -3, 0.86), { tilts: TILTS, bounce: BOUNCE.map((b) => b * 1.5), word: rot(-3, 600, -70) });
      const ls = build(L, (i) => ({ fill: SEQ[i], outline: SEQ_OUTLINE[i], ow: 8.5 }));
      return { defs: join(ls, "defs"), body: join(ls, "body") };
    },
  },
  {
    key: "3-sticker",
    name: "Die-cut sticker",
    note: "The letters on a paper sticker with a pine edge and the same hard offset shadow as the site's .sticker panels. Holds up on photos and busy backgrounds.",
    font: "dynapuff",
    iconStyle: { fill: T.aqua, outline: T.pine, capFill: T.paper, capEdge: T.ink },
    build() {
      const L = place(layout("dynapuff", "POKECAP", SIZE, -3, 0.86), { tilts: TILTS, bounce: BOUNCE.map((b) => b * 1.5), word: rot(-3, 600, -70) });
      const ls = build(L, (i) => ({ fill: SEQ[i], outline: T.pine, ow: 7.5 }));
      const all = ls.flatMap((l) => l.outlineRings);
      const paper = solid(offset(all, 13));
      const edge = solid(offset(all, 18));
      const back = `<path d="${ringsD(shift(edge, 7, 9))}" fill="${T.pine}"/><path d="${ringsD(edge)}" fill="${T.pine}"/><path d="${ringsD(paper)}" fill="${T.paper}"/>`;
      return { defs: join(ls, "defs"), body: back + join(ls, "body") };
    },
  },
  {
    key: "4-jelly",
    name: "Glossy jelly",
    note: "Each letter shades from a light top to a deeper base, with a crisp ink outline and glassy highlights. The most polished, and closest to the site's Liquid Glass panels.",
    font: "bagel",
    iconStyle: { fill: T.aqua, outline: T.ink, capFill: T.foam, capEdge: T.ink, jelly: true, dot: true },
    build() {
      const L = place(layout("bagel", "POKECAP", SIZE, 6, 0.84), { tilts: TILTS.map((t) => t * 0.6), bounce: BOUNCE, word: rot(-3, 600, -70) });
      const ls = build(L, (i) => ({ fill: SEQ[i], outline: T.ink, ow: 7, jelly: true, dot: true, glossInset: 4.5, glossWidth: 8 }));
      return { defs: join(ls, "defs"), body: join(ls, "body") };
    },
  },
  {
    key: "5-two-tone",
    name: "Poke + Cap two-tone",
    note: "Calmer and the easiest to read small: Poke in bluebell, Cap in caramel, one ink outline and a hard shadow. Keeps the puffy feel with fewer colours.",
    font: "fredoka",
    iconStyle: { fill: T.bluebell, outline: T.ink, capFill: T.butter, capEdge: T.ink },
    build() {
      const L = place(layout("fredoka", "POKECAP", SIZE, -2, 0.9), { word: rot(-3, 600, -70) });
      const ls = build(L, (i) => ({ fill: i < 4 ? T.bluebell : T.caramel, outline: T.ink, ow: 8 }));
      const shadow = shift(union(ls.flatMap((l) => l.outlineRings)), 6, 8);
      return { defs: join(ls, "defs"), body: `<path d="${ringsD(shadow)}" fill="${T.ink}"/>` + join(ls, "body") };
    },
  },
  {
    key: "6-cap-lockup",
    name: "Bottle cap lockup",
    note: "The app icon's bottle cap (21 flutes, like the BottleCap on the site) placed before the wordmark. A little wider, so it reads smaller in a tight header.",
    font: "dynapuff",
    iconStyle: { fill: T.paper, outline: T.pine, capFill: T.lagoon, capEdge: T.ink },
    build() {
      const L = place(layout("dynapuff", "POKECAP", SIZE, -3, 0.86), { tilts: TILTS, bounce: BOUNCE.map((b) => b * 1.5) });
      const ls = build(L, (i) => ({ fill: SEQ[i], outline: SEQ_OUTLINE[i], ow: 8.5 }));
      const first = L[0].bb;
      const R = 112;
      const cx = first.x1 - R - 26, cy = first.cy + 4;
      const icon = capIcon(this, cx, cy, R);
      return { defs: join(ls, "defs") + icon.defs, body: icon.body + join(ls, "body") };
    },
  },
];

/** A bottle cap holding the option's own puffy P. */
function capIcon(opt, cx, cy, R) {
  const st = opt.iconStyle;
  const size = R * 1.45;
  const P = place(layout(opt.font, "P", size, 0, opt.font === "fredoka" ? 1 : 0.9), { tilts: [opt.key === "5-two-tone" ? 0 : -5] })[0];
  const placedP = place([xform(P.cmds, tr(cx - P.bb.cx, cy - P.bb.cy))])[0];
  const ow = R * 0.075;
  const pl = letter(placedP, { prefix: "i", fill: st.fill, outline: st.outline, ow, jelly: st.jelly, dot: st.dot, glossInset: ow * 0.55, glossWidth: ow * 0.95 });
  return { defs: pl.defs, body: capBadge(cx, cy, R, { fill: st.capFill, edge: st.capEdge }) + pl.body };
}

function iconSvg(opt) {
  const icon = capIcon(opt, 248, 246, 228);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">\n<title>PokeCap</title>\n<defs>${icon.defs}</defs>\n${icon.body}\n</svg>\n`;
}

// --------------------------------------------------------------- run ------
const manifest = [];
for (const opt of options) {
  uid = 0;
  const { defs, body } = opt.build();
  const { svg, w, h } = await fitSvg(defs, body);
  const dir = `${OUT}/${opt.key}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/pokecap-wordmark.svg`, svg);
  const width = 1000;
  const png = await sharp(Buffer.from(svg), { density: Math.ceil((72 * width) / w) + 1 }).resize({ width }).png({ compressionLevel: 9 }).toBuffer();
  writeFileSync(`${dir}/pokecap-wordmark.png`, png);
  await sharp(png).webp({ quality: 92, alphaQuality: 100 }).toFile(`${dir}/pokecap-wordmark.webp`);
  uid = 0;
  const icon = iconSvg(opt);
  writeFileSync(`${dir}/icon.svg`, icon);
  await sharp(Buffer.from(icon), { density: 144 }).resize(512, 512).png({ compressionLevel: 9 }).toFile(`${dir}/icon-512.png`);
  manifest.push({ key: opt.key, name: opt.name, note: opt.note, font: opt.font, aspect: +(w / h).toFixed(3) });
  console.log(opt.key, "aspect", (w / h).toFixed(2), "svg", (svg.length / 1024).toFixed(0) + "KB");
}
writeFileSync(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 2));
