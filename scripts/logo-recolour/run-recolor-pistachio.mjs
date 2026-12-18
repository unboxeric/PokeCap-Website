import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { recolorWordmark, recolorIcon } from "./recolor.mjs";
import { palettes } from "./palettes-pistachio.mjs";
const OUT = process.argv[2] ?? "rc";
mkdirSync(OUT, { recursive: true });
for (const p of palettes) {
  const d = `${OUT}/${p.key}`; mkdirSync(d, { recursive: true });
  const info = await recolorWordmark("public/brand/pokecap-wordmark.png", p, `${d}/pokecap-wordmark.png`);
  await sharp(`${d}/pokecap-wordmark.png`).webp({ quality: 92, alphaQuality: 100 }).toFile(`${d}/pokecap-wordmark.webp`);
  await recolorIcon("public/brand/icon-512.png", p, `${d}/icon-512.png`);
  console.log(p.key, p.fills.join(" "), p.outline);
}
writeFileSync(`${OUT}/palettes.json`, JSON.stringify(palettes, null, 2));
