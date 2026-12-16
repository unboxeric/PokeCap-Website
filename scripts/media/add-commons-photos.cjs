/* eslint-disable @typescript-eslint/no-require-imports -- a plain Node helper script run by hand, not app code */
// One-off helper that added the second batch of Wikimedia Commons photos.
// It reads 3840 px thumbnails (downloaded from Commons, never the originals)
// and a metadata file, then writes public/media/photos/<id>.webp, appends the
// entries to src/data/media.ts and records the originals in sources.json.
//
//   node scripts/media/add-commons-photos.cjs <picked.json> <meta.json> <folder with KEY.jpg>
//
// Safe to run again: an id that is already in media.ts is skipped.
const sharp = require("sharp");
const fs = require("node:fs");
const path = require("node:path");

const [picked, meta, folder] = process.argv.slice(2).map((p) => path.resolve(p));
const ROOT = path.resolve(__dirname, "../..");
const LIST = path.join(ROOT, "src/data/media.ts");
const SOURCES = path.join(__dirname, "sources.json");

(async () => {
  let list = fs.readFileSync(LIST, "utf8");
  const sources = JSON.parse(fs.readFileSync(SOURCES, "utf8"));
  const metaById = JSON.parse(fs.readFileSync(meta, "utf8"));
  const entries = [];
  for (const item of JSON.parse(fs.readFileSync(picked, "utf8"))) {
    const m = metaById[item.key];
    const input = path.join(folder, `${item.key}.jpg`);
    if (!m || !fs.existsSync(input)) { console.log("skip (no file yet)", item.key); continue; }
    const [id, alt, tags, author] = m;
    if (list.includes(`id: "${id}"`) || list.includes(`"id": "${id}"`)) { console.log("already there", id); continue; }
    const out = path.join(ROOT, "public/media/photos", `${id}.webp`);
    const info = await sharp(input).rotate().resize({ width: 3840, withoutEnlargement: true }).webp({ quality: 78, effort: 6 }).toFile(out);
    const blur = await sharp(input).resize(16).webp({ quality: 40 }).toBuffer();
    const { channels } = await sharp(out).removeAlpha().stats();
    const [r, g, b] = channels.map((c) => Math.round(c.mean));
    const fileName = item.title.replace(/^File:/, "");
    const sourceUrl = "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(fileName.replace(/ /g, "_")).replace(/%28/g, "(").replace(/%29/g, ")").replace(/%2C/g, "%2C");
    const licence = item.license === "CC0" ? "CC0" : "Public domain";
    entries.push({
      id, src: `/media/photos/${id}.webp`, width: info.width, height: info.height, alt,
      blurDataURL: "data:image/webp;base64," + blur.toString("base64"),
      credit: { title: fileName.replace(/\.[a-z]+$/i, ""), author, sourceUrl, licence },
      tags, colour: `rgb(${r} ${g} ${b})`,
    });
    sources.photos.push({ id, commonsTitle: item.title, sourceUrl, author, licence: item.license, originalWidth: item.w, originalHeight: item.h });
    console.log(id, info.width, info.height, Math.round(info.size / 1024) + " KB");
  }
  if (entries.length === 0) return;
  const marker = "\n];\n\n/**\n * Ambient clips";
  if (!list.includes(marker)) throw new Error("media.ts layout changed: cannot find the end of the photos list");
  const text = entries.map((e) => "  " + JSON.stringify(e, null, 2).replace(/\n/g, "\n  ")).join(",\n");
  list = list.replace(marker, "\n" + text + "," + marker);
  fs.writeFileSync(LIST, list);
  fs.writeFileSync(SOURCES, JSON.stringify(sources, null, 2) + "\n");
})();
