// Builds the nature photos and video clips in public/media/ and the list the
// site reads them from (src/data/media.ts).
//
//   node scripts/media/build.mjs                 encode anything new, then rewrite the list
//   node scripts/media/build.mjs --only <id>     encode just one photo or clip
//   node scripts/media/build.mjs --force         encode everything again
//   node scripts/media/build.mjs --originals <folder>
//
// What to encode is described in scripts/media/sources.json. The originals
// themselves are large and are NOT kept in the repository: put them in
// scripts/media/originals/ (git ignores that folder). An entry whose original
// is missing is left alone as long as its encoded files are already in
// public/media/, so the list can always be rebuilt without the originals.
//
// Photos need nothing but this repository (sharp). Videos also need ffmpeg and
// ffprobe on the PATH. See scripts/media/README.md for the plain-words guide.
import sharp from "sharp";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const PUBLIC = path.join(ROOT, "public");
const LIST = path.join(ROOT, "src/data/media.ts");

// The licences the site accepts. The first two are the only ones allowed for
// files that came from somewhere else. To use this script for the owner's own
// photos, add a wording here (for example "Own photo") and the generated type
// in src/data/media.ts follows; the component that shows credits must then be
// taught how to word it.
const LICENCES = ["Public domain", "CC0"];
const TAGS = ["ocean", "beach", "island", "forest", "waterfall", "mountain", "lake", "sky", "river", "autumn", "sunrise", "mist", "tall-ok"];

const PHOTO_WIDTH = 3840;
const PHOTO_MAX_BYTES = 1.6 * 1024 * 1024;
const UHD = { width: 3840, height: 2160, maxBytes: 14 * 1024 * 1024, crf: 24, crfLimit: 34 };
const HD = { width: 1920, height: 1080, maxBytes: 4 * 1024 * 1024, crf: 23, crfLimit: 34 };
const WEBM = { width: 1920, height: 1080, maxBytes: 3 * 1024 * 1024, crf: 33, crfLimit: 45 };
const MAX_FPS = 30;

// ---------------------------------------------------------------- arguments
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const FORCE = flag("--force");
const ONLY = option("--only");
const ORIGINALS = path.resolve(option("--originals") ?? path.join(HERE, "originals"));

const sources = JSON.parse(await readFile(path.join(HERE, "sources.json"), "utf8"));
checkSources(sources);

await mkdir(path.join(PUBLIC, "media/photos"), { recursive: true });
await mkdir(path.join(PUBLIC, "media/videos"), { recursive: true });

const photoEntries = [];
for (const source of sources.photos) {
  const out = path.join(PUBLIC, "media/photos", `${source.id}.webp`);
  if (wanted(source, [out])) await encodePhoto(source, out);
  if (!existsSync(out)) {
    console.warn(`! ${source.id}: no original and no encoded file, left out of the list`);
    continue;
  }
  photoEntries.push(await describePhoto(source, out));
}

const videoEntries = [];
for (const source of sources.videos) {
  const base = path.join(PUBLIC, "media/videos", source.id);
  const files = {
    uhd: `${base}-2160.mp4`,
    hd: `${base}-1080.mp4`,
    webm: `${base}-1080.webm`,
    poster: `${base}-poster.webp`,
  };
  if (wanted(source, [files.uhd, files.hd, files.poster])) await encodeVideo(source, files);
  if (![files.uhd, files.hd, files.poster].every((file) => existsSync(file))) {
    console.warn(`! ${source.id}: no original and no encoded files, left out of the list`);
    continue;
  }
  videoEntries.push(await describeVideo(source, files));
}

await writeFile(LIST, renderList(photoEntries, videoEntries));
console.log(`\nWrote ${path.relative(ROOT, LIST)}: ${photoEntries.length} photos, ${videoEntries.length} videos`);

// ------------------------------------------------------------------ helpers

/** Should this entry be encoded on this run? */
function wanted(source, outputs) {
  if (ONLY && ONLY !== source.id) return false;
  const original = path.join(ORIGINALS, source.file);
  if (!existsSync(original)) return false;
  return FORCE || ONLY === source.id || !outputs.every((file) => existsSync(file));
}

function checkSources({ photos, videos }) {
  const seen = new Set();
  const problems = [];
  for (const [kind, list] of [
    ["photo", photos],
    ["video", videos],
  ]) {
    for (const s of list) {
      const where = `${kind} "${s.id}"`;
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.id ?? "")) problems.push(`${where}: id must be lower-case words joined by dashes`);
      if (seen.has(`${kind}:${s.id}`)) problems.push(`${where}: id is used twice`);
      seen.add(`${kind}:${s.id}`);
      for (const field of ["file", "title", "author", "sourceUrl", "alt"]) {
        if (typeof s[field] !== "string" || s[field].trim() === "") problems.push(`${where}: "${field}" is missing`);
      }
      if (!LICENCES.includes(s.licence)) problems.push(`${where}: licence must be one of ${LICENCES.join(", ")}`);
      if (!/^https:\/\//.test(s.sourceUrl ?? "")) problems.push(`${where}: sourceUrl must start with https://`);
      for (const tag of s.tags ?? []) if (!TAGS.includes(tag)) problems.push(`${where}: unknown tag "${tag}"`);
      if (kind === "video" && !(s.seconds >= 4 && s.seconds <= 20)) problems.push(`${where}: "seconds" should be between 4 and 20`);
    }
  }
  if (problems.length > 0) {
    console.error("scripts/media/sources.json needs fixing:\n- " + problems.join("\n- "));
    process.exit(1);
  }
}

function megabytes(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

// ------------------------------------------------------------------- photos

async function encodePhoto(source, out) {
  const original = path.join(ORIGINALS, source.file);
  // rotate() with no argument applies the camera's orientation tag. sharp
  // converts to sRGB and drops all metadata (location, camera) by default.
  let image = sharp(original, { limitInputPixels: false }).rotate();
  if (source.crop) image = image.extract(source.crop);
  const prepared = await image
    .resize({ width: PHOTO_WIDTH, withoutEnlargement: true, kernel: "lanczos3" })
    .png({ compressionLevel: 1 })
    .toBuffer({ resolveWithObject: true });
  if (prepared.info.width < PHOTO_WIDTH) {
    console.warn(`! ${source.id}: the original is only ${prepared.info.width} pixels wide, so this is not a 4K photo`);
  }
  // Start at quality 82 and step down until the file fits the size budget.
  let buffer;
  let quality = 82;
  for (; quality >= 60; quality -= 3) {
    buffer = await sharp(prepared.data).webp({ quality, effort: 6, smartSubsample: true }).toBuffer();
    if (buffer.length <= PHOTO_MAX_BYTES) break;
  }
  await writeFile(out, buffer);
  console.log(`photo ${source.id}: ${prepared.info.width}x${prepared.info.height}, quality ${Math.max(quality, 60)}, ${megabytes(buffer.length)}`);
}

async function describePhoto(source, out) {
  const { width, height } = await sharp(out).metadata();
  return {
    id: source.id,
    src: `/media/photos/${source.id}.webp`,
    width,
    height,
    alt: source.alt,
    blurDataURL: await blurDataURL(out),
    credit: creditOf(source),
    tags: source.tags ?? [],
    colour: await averageColour(out),
  };
}

/** A 16-pixel-wide copy as a data URI, shown blurred while the real photo loads. */
async function blurDataURL(file) {
  const tiny = await sharp(file).resize({ width: 16 }).webp({ quality: 50 }).toBuffer();
  return `data:image/webp;base64,${tiny.toString("base64")}`;
}

async function averageColour(file) {
  const { channels } = await sharp(file).removeAlpha().stats();
  const [r, g, b] = channels.map((channel) => Math.round(channel.mean));
  return `rgb(${r}, ${g}, ${b})`;
}

function creditOf(source) {
  return { title: source.title, author: source.author, sourceUrl: source.sourceUrl, licence: source.licence };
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

async function encodeVideo(source, files) {
  const original = path.join(ORIGINALS, source.file);
  const info = await probe(original);
  if (info.width < UHD.width || info.height < UHD.height) {
    // Never stretch smaller footage and call it 4K.
    console.error(`x ${source.id}: the original is ${info.width}x${info.height}; a clip must be at least ${UHD.width}x${UHD.height}`);
    process.exit(1);
  }
  if (["smpte2084", "arib-std-b67"].includes(info.transfer)) {
    console.error(`x ${source.id}: this is HDR footage, which would look washed out. Export it as standard (SDR, Rec. 709) first.`);
    process.exit(1);
  }
  const start = source.start ?? 0;
  const seconds = source.seconds;
  const fade = source.loop === "crossfade" ? 1 : 0;
  if (start + seconds + fade > info.seconds + 0.05) {
    console.error(`x ${source.id}: start + seconds runs past the end of the original (${info.seconds.toFixed(1)} s)`);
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
      uhd: await fitToBudget(`${source.id} 2160p mp4`, UHD, h264(UHD), files.uhd),
      hd: await fitToBudget(`${source.id} 1080p mp4`, HD, h264(HD), files.hd),
      webm: await fitToBudget(`${source.id} 1080p webm`, WEBM, vp9, files.webm),
    };
    console.log(`video ${source.id}: ${seconds} s at ${fps} fps, ${fade ? "seamless loop" : "plain cut"}, poster ${megabytes(poster.length)}`, made);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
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

async function describeVideo(source, files) {
  const info = await probe(files.uhd);
  const url = (file) => "/" + path.relative(PUBLIC, file).split(path.sep).join("/");
  return {
    id: source.id,
    poster: url(files.poster),
    width: info.width,
    height: info.height,
    seconds: Math.round(info.seconds * 10) / 10,
    sources: {
      hd: url(files.hd),
      uhd: url(files.uhd),
      ...(existsSync(files.webm) ? { webm: url(files.webm) } : {}),
    },
    alt: source.alt,
    credit: creditOf(source),
    tags: source.tags ?? [],
  };
}

// ----------------------------------------------------------------- the list

function renderList(photos, videos) {
  const licenceType = LICENCES.map((licence) => JSON.stringify(licence)).join(" | ");
  const data = (value) => JSON.stringify(value, null, 2);
  return `// GENERATED FILE. Do not edit by hand: change scripts/media/sources.json and run
//   node scripts/media/build.mjs
// (see scripts/media/README.md).

/**
 * The nature photos and short video clips in public/media/.
 *
 * Every file here is public domain or CC0 (or, later, the owner's own), and
 * each entry records where it came from. They are scenery: nothing in them is
 * PokeCap's stock, staff, premises or events, so never caption them as such.
 */

export interface MediaCredit {
  /** The work's title where it was published. */
  title: string;
  /** The photographer or agency. */
  author: string;
  /** The page it came from. Always https. */
  sourceUrl: string;
  licence: ${licenceType};
}

export interface Photo {
  id: string;
  /** Path under public/. ${PHOTO_WIDTH} pixels wide (4K). */
  src: string;
  width: number;
  height: number;
  /** One plain sentence saying what is in the picture. */
  alt: string;
  /** A 16-pixel-wide copy as a data URI, for a blurred placeholder. */
  blurDataURL: string;
  credit: MediaCredit;
  tags: readonly string[];
  /** average colour as a token-free rgb() string, for a placeholder */
  colour: string;
}

export interface VideoClip {
  id: string;
  /** The clip's first frame as a still, 3840 pixels wide. Path under public/. */
  poster: string;
  /** Size of the largest version (sources.uhd). */
  width: number;
  height: number;
  /** Length of the clip. The clips have no sound track. */
  seconds: number;
  /** hd is 1920x1080 MP4, uhd is 3840x2160 MP4, webm is 1920x1080 VP9. */
  sources: { hd: string; uhd: string; webm?: string };
  /** One plain sentence saying what the clip shows. */
  alt: string;
  credit: MediaCredit;
  tags: readonly string[];
}

export const photos: readonly Photo[] = ${data(photos)};

export const videos: readonly VideoClip[] = ${data(videos)};

/** Look a photo up by id. Throws on an unknown id, so a typo fails the build. */
export function photo(id: string): Photo {
  const found = photos.find((item) => item.id === id);
  if (!found) throw new Error(\`Unknown photo "\${id}". See src/data/media.ts for the list.\`);
  return found;
}

/** Look a video clip up by id. Throws on an unknown id, so a typo fails the build. */
export function video(id: string): VideoClip {
  const found = videos.find((item) => item.id === id);
  if (!found) throw new Error(\`Unknown video "\${id}". See src/data/media.ts for the list.\`);
  return found;
}
`;
}
