// Prepares nature photos and video clips for public/media/, and checks that
// the three places that describe them agree. See scripts/media/README.md for
// the plain-words guide.
//
//   node scripts/media/build.mjs check
//       Checks src/data/media.ts, scripts/media/sources.json and the files in
//       public/media/ against each other. Changes nothing. Run it after every
//       change to any of the three.
//
//   node scripts/media/build.mjs photo <id> [original] [--out <folder>]
//       Makes public/media/photos/<id>.webp from an original, then prints the
//       entry to paste into the `photos` list in src/data/media.ts.
//
//   node scripts/media/build.mjs video <id> <original> --seconds 10 [--start 12] [--loop crossfade|cut] [--out <folder>]
//       Makes the four files of a clip in public/media/videos/, then prints
//       the entry to paste into the `videos` list in src/data/media.ts.
//
// The id must already have a record in scripts/media/sources.json (its
// credit: where it came from, who made it, its licence). Without [original],
// the photo is looked for in scripts/media/originals/ as <id>.jpg (or .jpeg,
// .png, .tif, .tiff, .webp). --out writes the files somewhere else, to look
// at them before they go on the site.
//
// This script never writes src/data/media.ts: that file is kept by hand (it
// also says which photo each page shows), so the script prints the entry and
// a person pastes it in and writes its description.
//
// Photos need nothing but this repository (sharp). Videos also need ffmpeg and
// ffprobe on the PATH.
import sharp from "sharp";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const PUBLIC = path.join(ROOT, "public");
const LIST = path.join(ROOT, "src/data/media.ts");
const SOURCES = path.join(HERE, "sources.json");
const ORIGINALS = path.join(HERE, "originals");

// The licences the site accepts. These two are the only ones allowed for
// files that came from somewhere else. A photo the owner took needs its own
// wording added here, in the MediaCredit type in src/data/media.ts, and in
// the credits on /credits.
const LICENCES = ["Public domain", "CC0"];
const TAGS = ["ocean", "beach", "island", "forest", "waterfall", "mountain", "lake", "sky", "river", "autumn", "sunrise", "mist", "tall-ok"];

const PHOTO_WIDTH = 3840;
const PHOTO_MAX_BYTES = 1.6 * 1024 * 1024;
const MEDIA_MAX_BYTES = 80 * 1024 * 1024;
const UHD = { width: 3840, height: 2160, maxBytes: 14 * 1024 * 1024, crf: 24, crfLimit: 34 };
const HD = { width: 1920, height: 1080, maxBytes: 4 * 1024 * 1024, crf: 23, crfLimit: 34 };
const WEBM = { width: 1920, height: 1080, maxBytes: 3 * 1024 * 1024, crf: 33, crfLimit: 45 };
const MAX_FPS = 30;
const ORIGINAL_EXTENSIONS = [".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp"];

// ---------------------------------------------------------------- arguments
const [command, ...rest] = process.argv.slice(2);
const options = {};
const positional = [];
for (let i = 0; i < rest.length; i += 1) {
  if (rest[i].startsWith("--")) options[rest[i].slice(2)] = rest[(i += 1)];
  else positional.push(rest[i]);
}

if (command === "check") await check();
else if (command === "photo") await makePhoto(positional[0], positional[1]);
else if (command === "video") await makeVideo(positional[0], positional[1]);
else {
  console.error("Usage: node scripts/media/build.mjs check | photo <id> [original] | video <id> <original> --seconds <n>");
  console.error("See scripts/media/README.md.");
  process.exit(1);
}

// ------------------------------------------------------------------ records

async function readSources() {
  return JSON.parse(await readFile(SOURCES, "utf8"));
}

/** Problems with one record in sources.json, as sentences. Every record has the same shape. */
function recordProblems(record, kind) {
  const where = `${kind} "${record.id}" in sources.json`;
  const problems = [];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(record.id ?? "")) problems.push(`${where}: id must be lower-case words joined by dashes`);
  for (const field of ["commonsTitle", "sourceUrl", "author"]) {
    if (typeof record[field] !== "string" || record[field].trim() === "") problems.push(`${where}: "${field}" is missing`);
  }
  if (!/^File:/.test(record.commonsTitle ?? "")) problems.push(`${where}: commonsTitle must start with "File:", as on Commons`);
  if (!/^https:\/\//.test(record.sourceUrl ?? "")) problems.push(`${where}: sourceUrl must start with https://`);
  if (!LICENCES.includes(record.licence)) problems.push(`${where}: licence must be one of ${LICENCES.join(", ")}`);
  for (const field of ["originalWidth", "originalHeight"]) {
    if (!(Number.isInteger(record[field]) && record[field] > 0)) problems.push(`${where}: "${field}" must be the original's size in pixels`);
  }
  return problems;
}

async function findRecord(id, kind) {
  const sources = await readSources();
  const record = sources[`${kind}s`].find((item) => item.id === id);
  if (!record) {
    console.error(`x There is no ${kind} "${id}" in scripts/media/sources.json. Add its record first (see the README).`);
    process.exit(1);
  }
  const problems = recordProblems(record, kind);
  if (problems.length > 0) {
    console.error(problems.map((problem) => `x ${problem}`).join("\n"));
    process.exit(1);
  }
  return record;
}

/** The credit as media.ts writes it. The title is the Commons file name without "File:" and the extension. */
function creditOf(record) {
  return {
    title: record.commonsTitle.replace(/^File:/, "").replace(/\.[a-z0-9]+$/i, ""),
    author: record.author,
    sourceUrl: record.sourceUrl,
    licence: record.licence,
  };
}

/** A path from the project folder when it is inside it, the full path otherwise. */
function shortName(file) {
  const relative = path.relative(ROOT, file);
  return relative.startsWith("..") ? file : relative;
}

function megabytes(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

/** "1 clip", "2 clips". */
function count(amount, word) {
  return `${amount} ${word}${amount === 1 ? "" : "s"}`;
}

/** Writes `value` the way the entries in media.ts are written (unquoted keys, trailing commas). */
function asCode(value, indent = "  ") {
  const inner = indent + "  ";
  if (Array.isArray(value)) return `[${value.map((item) => asCode(item, indent)).join(", ")}]`;
  if (value && typeof value === "object") {
    const lines = Object.entries(value).map(([key, item]) => {
      const name = /^[a-z][a-zA-Z0-9]*$/.test(key) ? key : JSON.stringify(key);
      return `${inner}${name}: ${asCode(item, inner)},`;
    });
    return `{\n${lines.join("\n")}\n${indent}}`;
  }
  return JSON.stringify(value);
}

function printEntry(listName, entry) {
  console.log(`\nPaste this into the \`${listName}\` list in src/data/media.ts, then write its alt text and tags:\n`);
  console.log(`  ${asCode(entry)},\n`);
  console.log("Then run: node scripts/media/build.mjs check");
}

// -------------------------------------------------------------------- check

async function check() {
  const problems = [];
  const warnings = [];
  const sources = await readSources();
  const media = await loadMediaList();

  for (const kind of ["photo", "video"]) {
    const seen = new Set();
    for (const record of sources[`${kind}s`] ?? []) {
      problems.push(...recordProblems(record, kind));
      if (seen.has(record.id)) problems.push(`${kind} "${record.id}" is in sources.json twice`);
      seen.add(record.id);
    }
  }

  const records = new Map(sources.photos.map((record) => [record.id, record]));
  const listed = new Set();
  for (const photo of media.photos) {
    const where = `photo "${photo.id}" in media.ts`;
    if (listed.has(photo.id)) problems.push(`${where} is listed twice`);
    listed.add(photo.id);
    const record = records.get(photo.id);
    if (!record) problems.push(`${where} has no record in sources.json`);
    else {
      const expected = creditOf(record);
      for (const field of Object.keys(expected)) {
        if (photo.credit[field] !== expected[field]) {
          problems.push(`${where}: credit.${field} is ${JSON.stringify(photo.credit[field])}, sources.json says ${JSON.stringify(expected[field])}`);
        }
      }
    }
    if (!photo.alt?.trim() || /TODO/.test(photo.alt)) problems.push(`${where} needs its alt text`);
    for (const tag of photo.tags) if (!TAGS.includes(tag)) problems.push(`${where}: unknown tag "${tag}"`);
    if (photo.src !== `/media/photos/${photo.id}.webp`) problems.push(`${where}: src should be /media/photos/${photo.id}.webp`);
    const file = path.join(PUBLIC, photo.src);
    if (!existsSync(file)) {
      problems.push(`${where}: ${photo.src} is not in public/`);
      continue;
    }
    const { width, height } = await sharp(file).metadata();
    if (width !== photo.width || height !== photo.height) {
      problems.push(`${where} says ${photo.width}x${photo.height}, the file is ${width}x${height}`);
    }
    const { size } = await stat(file);
    if (size > PHOTO_MAX_BYTES) warnings.push(`${photo.src} is ${megabytes(size)}, over the ${megabytes(PHOTO_MAX_BYTES)} aim`);
  }
  for (const id of records.keys()) if (!listed.has(id)) problems.push(`photo "${id}" is in sources.json but not in media.ts`);
  for (const name of await visibleFiles(path.join(PUBLIC, "media/photos"))) {
    if (!listed.has(name.replace(/\.webp$/, ""))) problems.push(`public/media/photos/${name} is not listed in media.ts`);
  }

  // A clip is credited either by its own record, or (like the waterfall drift,
  // made from a photo) with the credit of the photo it was made from.
  const videoRecords = new Map((sources.videos ?? []).map((record) => [record.id, record]));
  const photoCredits = media.photos.map((photo) => JSON.stringify(photo.credit));
  const clipFiles = new Set();
  for (const clip of media.videos) {
    const where = `video "${clip.id}" in media.ts`;
    const record = videoRecords.get(clip.id);
    const credited = record
      ? JSON.stringify(clip.credit) === JSON.stringify(creditOf(record))
      : photoCredits.includes(JSON.stringify(clip.credit));
    if (!credited) problems.push(`${where}: its credit matches neither a video record nor a photo in sources.json`);
    if (!clip.alt?.trim() || /TODO/.test(clip.alt)) problems.push(`${where} needs its alt text`);
    for (const tag of clip.tags) if (!TAGS.includes(tag)) problems.push(`${where}: unknown tag "${tag}"`);
    for (const url of [clip.poster, clip.sources.hd, clip.sources.uhd, clip.sources.webm]) {
      if (!url) continue;
      clipFiles.add(path.posix.basename(url));
      if (!existsSync(path.join(PUBLIC, url))) problems.push(`${where}: ${url} is not in public/`);
    }
  }
  for (const name of await visibleFiles(path.join(PUBLIC, "media/videos"))) {
    if (!clipFiles.has(name)) problems.push(`public/media/videos/${name} is not used by any clip in media.ts`);
  }

  for (const [page, id] of Object.entries(media.pagePhotos ?? {})) {
    if (!listed.has(id)) problems.push(`pagePhotos.${page} asks for "${id}", which is not in the photos list`);
  }

  const total = await folderSize(path.join(PUBLIC, "media"));
  if (total > MEDIA_MAX_BYTES) warnings.push(`public/media is ${megabytes(total)}, over the ${megabytes(MEDIA_MAX_BYTES)} limit`);

  for (const warning of warnings) console.warn(`! ${warning}`);
  if (problems.length > 0) {
    console.error(problems.map((problem) => `x ${problem}`).join("\n"));
    process.exit(1);
  }
  console.log(`All in order: ${count(media.photos.length, "photo")}, ${count(media.videos.length, "clip")}, public/media is ${megabytes(total)}.`);
}

/**
 * Loads src/data/media.ts as it is. Node strips the TypeScript types itself
 * (Node 22.18 or newer). The file imports nothing, so a copy with the .mts
 * ending loads the same, without Node's "module type" warning.
 */
async function loadMediaList() {
  const work = await mkdtemp(path.join(tmpdir(), "pokecap-media-"));
  try {
    const copy = path.join(work, "media.mts");
    await writeFile(copy, await readFile(LIST, "utf8"));
    return await import(pathToFileURL(copy).href);
  } catch (error) {
    // Node before 22.18 cannot read TypeScript files, and its error does not
    // say that a newer Node is the fix.
    if (error.code === "ERR_UNKNOWN_FILE_EXTENSION") {
      console.error(`x Node ${process.versions.node} could not read src/data/media.ts, which is TypeScript. Node 22.18 or newer reads it as it is: install the current LTS from https://nodejs.org.`);
      console.error(`  (${error.message})`);
      await rm(work, { recursive: true, force: true });
      process.exit(1);
    }
    throw error;
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

/**
 * The files in a folder, leaving out hidden ones such as the .DS_Store that a
 * Mac adds to any folder opened in Finder.
 */
async function visibleFiles(folder) {
  if (!existsSync(folder)) return [];
  return (await readdir(folder, { withFileTypes: true }))
    .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
    .map((entry) => entry.name);
}

async function folderSize(folder) {
  let total = 0;
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const full = path.join(folder, entry.name);
    total += entry.isDirectory() ? await folderSize(full) : (await stat(full)).size;
  }
  return total;
}

// ------------------------------------------------------------------- photos

async function makePhoto(id, given) {
  if (!id) {
    console.error("Usage: node scripts/media/build.mjs photo <id> [original]");
    process.exit(1);
  }
  const record = await findRecord(id, "photo");
  const original = given
    ? path.resolve(given)
    : ORIGINAL_EXTENSIONS.map((extension) => path.join(ORIGINALS, id + extension)).find((file) => existsSync(file));
  if (!original || !existsSync(original)) {
    console.error(`x No original found. Put it in scripts/media/originals/ as ${id}.jpg, or give its path after the id.`);
    process.exit(1);
  }
  const folder = path.resolve(options.out ?? path.join(PUBLIC, "media/photos"));
  await mkdir(folder, { recursive: true });
  const out = path.join(folder, `${id}.webp`);

  // rotate() with no argument applies the camera's orientation tag. sharp
  // converts to sRGB and drops all metadata (location, camera) by default.
  const source = sharp(original, { limitInputPixels: false });
  // A quick guard against encoding the wrong file. A phone photo may be
  // stored on its side (orientation 5 to 8), so either way round counts.
  const { width: w, height: h } = await sharp(original, { limitInputPixels: false }).metadata();
  const sameSize = (a, b) => a === record.originalWidth && b === record.originalHeight;
  if (!sameSize(w, h) && !sameSize(h, w)) {
    console.warn(`! sources.json says the original is ${record.originalWidth}x${record.originalHeight}; this file is ${w}x${h}. Is it the right file?`);
  }
  const prepared = await source
    .rotate()
    .resize({ width: PHOTO_WIDTH, withoutEnlargement: true, kernel: "lanczos3" })
    .png({ compressionLevel: 1 })
    .toBuffer({ resolveWithObject: true });
  if (prepared.info.width < PHOTO_WIDTH) {
    console.warn(`! the original is only ${prepared.info.width} pixels wide, so this is not a 4K photo`);
  }
  // Start at quality 82 and step down (to 61 at the lowest) until the file
  // fits the size aim.
  let buffer;
  let used = 82;
  for (let quality = 82; quality >= 60; quality -= 3) {
    buffer = await sharp(prepared.data).webp({ quality, effort: 6, smartSubsample: true }).toBuffer();
    used = quality;
    if (buffer.length <= PHOTO_MAX_BYTES) break;
  }
  await writeFile(out, buffer);
  console.log(`Wrote ${shortName(out)}: ${prepared.info.width}x${prepared.info.height}, quality ${used}, ${megabytes(buffer.length)}`);
  if (buffer.length > PHOTO_MAX_BYTES) {
    console.warn(`! still over the ${megabytes(PHOTO_MAX_BYTES)} aim at the lowest quality. A calmer photo (less fine detail such as leaves or grass) will be smaller.`);
  }

  printEntry("photos", {
    id,
    src: `/media/photos/${id}.webp`,
    width: prepared.info.width,
    height: prepared.info.height,
    alt: "TODO: one plain sentence saying what is in the picture.",
    blurDataURL: await blurDataURL(out),
    credit: creditOf(record),
    tags: [],
    colour: await averageColour(out),
  });
}

/** A 16-pixel-wide copy as a data URI, shown blurred while the real photo loads. */
async function blurDataURL(file) {
  const tiny = await sharp(file).resize({ width: 16 }).webp({ quality: 40 }).toBuffer();
  return `data:image/webp;base64,${tiny.toString("base64")}`;
}

async function averageColour(file) {
  const { channels } = await sharp(file).removeAlpha().stats();
  const [r, g, b] = channels.map((channel) => Math.round(channel.mean));
  return `rgb(${r} ${g} ${b})`;
}

// ------------------------------------------------------------------- videos

async function ffmpeg(argv) {
  try {
    await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...argv], { maxBuffer: 64 * 1024 * 1024 });
  } catch (error) {
    if (error.code === "ENOENT") {
      console.error("ffmpeg was not found. Install it (https://ffmpeg.org) to encode videos; photos do not need it.");
      process.exit(1);
    }
    throw error;
  }
}

async function probe(file) {
  const { stdout } = await run("ffprobe", [
    "-v", "error", "-select_streams", "v:0",
    "-show_entries", "stream=width,height,r_frame_rate,color_transfer:format=duration",
    "-of", "json", file,
  ]);
  const data = JSON.parse(stdout);
  const stream = data.streams[0];
  const [n, d] = stream.r_frame_rate.split("/").map(Number);
  return {
    width: stream.width,
    height: stream.height,
    fps: n / (d || 1),
    seconds: Number(data.format.duration),
    transfer: stream.color_transfer,
  };
}

async function makeVideo(id, given) {
  const seconds = Number(options.seconds);
  const start = Number(options.start ?? 0);
  const loop = options.loop ?? "crossfade";
  if (!id || !given || !(seconds >= 4 && seconds <= 20) || !(start >= 0) || !["crossfade", "cut"].includes(loop)) {
    console.error("Usage: node scripts/media/build.mjs video <id> <original> --seconds <4 to 20> [--start <seconds>] [--loop crossfade|cut]");
    process.exit(1);
  }
  const record = await findRecord(id, "video");
  const original = path.resolve(given);
  if (!existsSync(original)) {
    console.error(`x ${given} was not found`);
    process.exit(1);
  }
  const folder = path.resolve(options.out ?? path.join(PUBLIC, "media/videos"));
  await mkdir(folder, { recursive: true });
  const base = path.join(folder, id);
  const files = { uhd: `${base}-2160.mp4`, hd: `${base}-1080.mp4`, webm: `${base}-1080.webm`, poster: `${base}-poster.webp` };

  const info = await probe(original);
  if (info.width < UHD.width || info.height < UHD.height) {
    // Never stretch smaller footage and call it 4K.
    console.error(`x the original is ${info.width}x${info.height}; a clip must be at least ${UHD.width}x${UHD.height}`);
    process.exit(1);
  }
  if (["smpte2084", "arib-std-b67"].includes(info.transfer)) {
    console.error("x this is HDR footage, which would look washed out. Export it as standard (SDR, Rec. 709) first.");
    process.exit(1);
  }
  const fade = loop === "crossfade" ? 1 : 0;
  if (start + seconds + fade > info.seconds + 0.05) {
    console.error(`x start + seconds runs past the end of the original (${info.seconds.toFixed(1)} s)`);
    process.exit(1);
  }
  const fps = Math.min(MAX_FPS, Math.round(info.fps * 1000) / 1000);
  const work = await mkdtemp(path.join(tmpdir(), "pokecap-media-"));
  try {
    // 1. A near-lossless 4K "master" of just the seconds we want. Scale to
    //    cover 3840x2160 and trim the overflow, so wider or taller originals
    //    are cropped a little and never squashed.
    const frame = `fps=${fps},scale=${UHD.width}:${UHD.height}:force_original_aspect_ratio=increase:flags=lanczos,crop=${UHD.width}:${UHD.height},setsar=1,format=yuv420p`;
    // For a seamless loop, read one extra second and dissolve the last second
    // of the clip into the second before the clip starts, so the final frame
    // flows straight back into the first.
    const graph = fade
      ? `[0:v]${frame},split[a][b];` +
        `[a]trim=start=${fade}:duration=${seconds},setpts=PTS-STARTPTS[body];` +
        `[b]trim=start=0:duration=${fade},setpts=PTS-STARTPTS[lead];` +
        `[body][lead]xfade=transition=fade:duration=${fade}:offset=${seconds - fade},format=yuv420p[v]`
      : `[0:v]${frame},trim=start=0:duration=${seconds},setpts=PTS-STARTPTS[v]`;
    const master = path.join(work, "master.mkv");
    await ffmpeg([
      "-ss", String(start), "-t", String(seconds + fade + 0.5), "-i", original,
      "-filter_complex", graph, "-map", "[v]", "-an",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "10", master,
    ]);

    // 2. The poster is the first frame, so the still and the video line up.
    const still = path.join(work, "poster.png");
    await ffmpeg(["-i", master, "-frames:v", "1", still]);
    let poster;
    for (let quality = 80; quality >= 60; quality -= 4) {
      poster = await sharp(still).webp({ quality, effort: 6, smartSubsample: true }).toBuffer();
      if (poster.length <= PHOTO_MAX_BYTES) break;
    }
    await writeFile(files.poster, poster);

    // 3. The versions browsers play. No sound track at all (-an).
    const colour = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"];
    const h264 = (target) => (crf, out) =>
      ffmpeg([
        "-i", master, "-an",
        "-vf", `scale=${target.width}:${target.height}:flags=lanczos,format=yuv420p`,
        "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", String(crf),
        "-g", String(Math.round(fps * 2)), ...colour, "-movflags", "+faststart", out,
      ]);
    const vp9 = (crf, out) =>
      ffmpeg([
        "-i", master, "-an",
        "-vf", `scale=${WEBM.width}:${WEBM.height}:flags=lanczos,format=yuv420p`,
        "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", String(crf), "-row-mt", "1",
        "-deadline", "good", "-cpu-used", "2", ...colour, out,
      ]);
    const made = {
      uhd: await fitToBudget(`${id} 2160p mp4`, UHD, h264(UHD), files.uhd),
      hd: await fitToBudget(`${id} 1080p mp4`, HD, h264(HD), files.hd),
      webm: await fitToBudget(`${id} 1080p webm`, WEBM, vp9, files.webm),
    };
    console.log(`Made ${id}: ${seconds} s at ${fps} fps, ${fade ? "seamless loop" : "plain cut"}, poster ${megabytes(poster.length)}`, made);
  } finally {
    await rm(work, { recursive: true, force: true });
  }

  const made = await probe(files.uhd);
  const url = (file) => `/media/videos/${path.basename(file)}`;
  printEntry("videos", {
    id,
    poster: url(files.poster),
    width: made.width,
    height: made.height,
    seconds: Math.round(made.seconds * 10) / 10,
    sources: { hd: url(files.hd), uhd: url(files.uhd), webm: url(files.webm) },
    alt: "TODO: one plain sentence saying what the clip shows.",
    credit: creditOf(record),
    tags: [],
  });
}

/** Raise the compression one step at a time until the file fits its budget. */
async function fitToBudget(label, target, encode, out) {
  for (let crf = target.crf; crf <= target.crfLimit; crf += 1) {
    await encode(crf, out);
    const { size } = await stat(out);
    if (size <= target.maxBytes) return `crf ${crf}, ${megabytes(size)}`;
  }
  console.error(`x ${label}: still over ${megabytes(target.maxBytes)} at the strongest setting. Pick a shorter or calmer stretch.`);
  process.exit(1);
}
