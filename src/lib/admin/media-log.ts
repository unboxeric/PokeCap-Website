import "server-only";
import { open, readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import * as cardModule from "@/data/card-examples";
import * as mediaModule from "@/data/media";
import * as showcaseModule from "@/data/showcase-cards";
// Imported as a whole module and read defensively: the product list changes
// shape from time to time (drawn today, perhaps photos later).
import * as productModule from "@/data/product-examples";
import { guidePath, guides } from "@/content/guides/registry";
import type { AdminSession } from "@/lib/auth/session";
import { AdminReadError } from "./queries";

/**
 * The media log for /admin/media: every photo, video and card image the
 * public site can show, with its credit, its licence, the files it points to
 * in public/, and the pages that load it.
 *
 * Two checks run on every entry:
 *  - the licence must be one CLAUDE.md allows for that kind of picture;
 *  - every file it points to must exist in public/.
 *
 * Read-only: nothing here changes a file. The work is split in two so it can
 * be tested without a disk: `buildMediaLog()` is pure and takes its file and
 * page lookups as arguments; `getMediaLog()` supplies the real ones.
 */

export type MediaKind = "photo" | "video" | "card" | "product";

export const KIND_LABELS: Record<MediaKind, string> = {
  photo: "Nature photo",
  video: "Video clip",
  card: "Card photo",
  product: "Product photo",
};

/** What the card photos are shown under. CLAUDE.md allows them as the one piece of official Pokémon material. */
export const CARD_LICENCE = "Card image © its makers, shown as an example";

/** One file an entry points to, as written in the data (a path under public/). */
export interface MediaFileRef {
  /** What this file is for: "Image", "Poster", "Video, 1080p" and so on. */
  role: string;
  path: string;
}

/** An entry as read from the data files, before any check. */
export interface RawMediaEntry {
  /** Unique across the whole log, e.g. "photo:palm-coast". */
  key: string;
  /** The id in its data file (what a page would refer to it by). */
  id: string;
  kind: MediaKind;
  title: string;
  width: number | null;
  height: number | null;
  licence: string;
  author: string;
  /** The page it came from, exactly as written in the data. Checked before it is ever shown. */
  sourceUrl: string | null;
  /** The first file is the one used as the thumbnail. */
  files: MediaFileRef[];
  /** The data file it is listed in, from the project folder. Defaults to the usual one for its kind. */
  dataFile?: string;
}

export interface CheckedFile extends MediaFileRef {
  /** true or false once checked; null when files could not be checked on this server. */
  exists: boolean | null;
  bytes: number | null;
}

export type MediaProblem = "missing-file" | "licence" | "source-link";

export interface MediaEntry {
  key: string;
  id: string;
  kind: MediaKind;
  kindLabel: string;
  title: string;
  width: number | null;
  height: number | null;
  licence: string;
  licenceAllowed: boolean;
  author: string;
  /** Only ever an https address; null when there is none or it was not https. */
  sourceUrl: string | null;
  files: CheckedFile[];
  /** Path of the picture to show as a thumbnail, or null when there is none to show. */
  thumbnail: string | null;
  /** Total size of the files that were found, in bytes. */
  bytes: number;
  /** Pages that load it; null when that could not be worked out here. */
  pages: string[] | null;
  /** Plain sentences, one per problem. Empty when all is well. */
  problems: string[];
  problemKinds: MediaProblem[];
}

export interface MediaLog {
  entries: MediaEntry[];
  totals: {
    entries: number;
    byKind: Record<MediaKind, number>;
    files: number;
    bytes: number;
    flagged: number;
    missingFiles: number;
    badLicences: number;
    /** Entries (other than card photos) with no https source link. */
    badSourceLinks: number;
  };
  /** False when this server has no copy of public/ to look in (so no file was called missing). */
  filesChecked: boolean;
  /** Files in the media folders of public/ that no entry lists. Null when not checked. */
  unlisted: string[] | null;
  /** Sealed products and graded cases drawn in code: shown on the site, but with no file to log. */
  drawnCount: number;
  /** Where "Used on" came from: a hand-kept map in media.ts, the code itself, or nowhere. */
  usageSource: "map" | "code" | "unknown";
}

// ---------------------------------------------------------------- licences

const normalise = (licence: string) =>
  licence.trim().toLowerCase().replace(/[’`]/g, "'").replace(/_/g, " ").replace(/\s+/g, " ");

const PUBLIC_DOMAIN = /^(public domain|pd)( mark( 1\.0)?)?$/;
const CC0 = /^cc0( 1\.0)?( universal)?$/;
const OWN = /^(the )?owner's own( photo| video)?$/;
const CC_BY = /^cc[ -]by( \d\.\d| \d)?$/;
const CC_BY_SA = /^cc[ -]by-sa( \d\.\d| \d)?$/;

/**
 * Whether a licence is one CLAUDE.md allows for this kind of picture.
 *  - Nature photos and videos: public domain, CC0, or the owner's own.
 *  - Product photos: those, plus CC BY and CC BY-SA (credited).
 *  - Card photos: the card rule (the owner's chosen examples), and nothing else.
 * Anything "NC" (non-commercial) or "ND" (no changes) is never allowed.
 */
export function isLicenceAllowed(kind: MediaKind, licence: string): boolean {
  const value = normalise(licence);
  if (kind === "card") return licence === CARD_LICENCE;
  const free = PUBLIC_DOMAIN.test(value) || CC0.test(value) || OWN.test(value);
  if (kind === "product") return free || CC_BY.test(value) || CC_BY_SA.test(value);
  return free;
}

/** The address, if it is a well-formed https link; otherwise null. */
export function safeHttpsUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- the pure builder

export interface MediaLogLookups {
  /**
   * Size of a file under public/ in bytes, or null when it is not there.
   * Leave it out when this server has no copy of public/: nothing is then
   * called missing.
   */
  fileSize?: (publicPath: string) => number | null;
  /** Pages that load an entry, or null when unknown. */
  pagesFor?: (entry: RawMediaEntry) => string[] | null;
  /** Every file under the media folders of public/, as paths like "/media/photos/a.webp". */
  publicFiles?: readonly string[];
  usageSource?: MediaLog["usageSource"];
  drawnCount?: number;
}

/** A path that safely names a file inside public/: starts with one "/", no "..", no address. */
export function isPublicPath(value: string): boolean {
  if (!value.startsWith("/") || value.startsWith("//")) return false;
  if (value.includes("\\") || value.includes("\0")) return false;
  return !value.split("/").some((part) => part === "..");
}

export function buildMediaLog(raw: readonly RawMediaEntry[], lookups: MediaLogLookups = {}): MediaLog {
  const { fileSize, pagesFor, publicFiles, usageSource = "unknown", drawnCount = 0 } = lookups;
  const filesChecked = typeof fileSize === "function";
  const listed = new Set<string>();

  const entries = raw.map((item): MediaEntry => {
    const problems: string[] = [];
    const problemKinds = new Set<MediaProblem>();

    const files = item.files.map((file): CheckedFile => {
      listed.add(file.path);
      if (!isPublicPath(file.path)) {
        problems.push(`${file.role} is not a file in the public folder: ${file.path}`);
        problemKinds.add("missing-file");
        return { ...file, exists: false, bytes: null };
      }
      if (!filesChecked) return { ...file, exists: null, bytes: null };
      const bytes = fileSize(file.path);
      if (bytes === null) {
        problems.push(`${file.role} file is missing: public${file.path}`);
        problemKinds.add("missing-file");
      }
      return { ...file, exists: bytes !== null, bytes };
    });

    const licenceAllowed = isLicenceAllowed(item.kind, item.licence);
    if (!licenceAllowed) {
      problems.push(
        item.licence.trim()
          ? `The licence "${item.licence}" is not one the site allows for a ${KIND_LABELS[item.kind].toLowerCase()}.`
          : "No licence is recorded.",
      );
      problemKinds.add("licence");
    }

    const sourceUrl = safeHttpsUrl(item.sourceUrl);
    // Card photos carry no source page; everything else must link to where it came from.
    if (item.kind !== "card" && !sourceUrl) {
      problems.push(
        item.sourceUrl ? "The source link is not an https address, so it is not shown." : "No source link is recorded.",
      );
      problemKinds.add("source-link");
    }

    const first = files[0];
    return {
      key: item.key,
      id: item.id,
      kind: item.kind,
      kindLabel: KIND_LABELS[item.kind],
      title: item.title,
      width: item.width,
      height: item.height,
      licence: item.licence,
      licenceAllowed,
      author: item.author,
      sourceUrl,
      files,
      // A missing or unsafe file is never put in an <img>.
      thumbnail: first && first.exists !== false && isPublicPath(first.path) ? first.path : null,
      bytes: files.reduce((sum, file) => sum + (file.bytes ?? 0), 0),
      pages: pagesFor ? pagesFor(item) : null,
      problems,
      problemKinds: [...problemKinds],
    };
  });

  const byKind: Record<MediaKind, number> = { photo: 0, video: 0, card: 0, product: 0 };
  for (const entry of entries) byKind[entry.kind] += 1;

  return {
    entries,
    totals: {
      entries: entries.length,
      byKind,
      files: entries.reduce((sum, entry) => sum + entry.files.length, 0),
      bytes: entries.reduce((sum, entry) => sum + entry.bytes, 0),
      flagged: entries.filter((entry) => entry.problems.length > 0).length,
      missingFiles: entries.reduce((sum, entry) => sum + entry.files.filter((file) => file.exists === false).length, 0),
      badLicences: entries.filter((entry) => !entry.licenceAllowed).length,
      badSourceLinks: entries.filter((entry) => entry.problemKinds.includes("source-link")).length,
    },
    filesChecked,
    unlisted: publicFiles ? publicFiles.filter((file) => !listed.has(file)).sort() : null,
    drawnCount,
    usageSource,
  };
}

// ---------------------------------------------------------------- reading the data files

type Loose = Record<string, unknown>;
const isObject = (value: unknown): value is Loose => typeof value === "object" && value !== null;
const text = (value: unknown): string | null => (typeof value === "string" && value.trim() ? value : null);
const count = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;

/** Nature photos and clips from src/data/media.ts. */
export function mediaEntries(module: Loose = mediaModule as unknown as Loose): RawMediaEntry[] {
  const out: RawMediaEntry[] = [];
  const photos = Array.isArray(module.photos) ? module.photos : [];
  const videos = Array.isArray(module.videos) ? module.videos : [];

  for (const photo of photos) {
    if (!isObject(photo)) continue;
    const credit = isObject(photo.credit) ? photo.credit : {};
    const id = text(photo.id) ?? "unnamed";
    out.push({
      key: `photo:${id}`,
      id,
      kind: "photo",
      title: text(credit.title) ?? id,
      width: count(photo.width),
      height: count(photo.height),
      licence: text(credit.licence) ?? "",
      author: text(credit.author) ?? "Not recorded",
      sourceUrl: text(credit.sourceUrl),
      files: [{ role: "Image", path: text(photo.src) ?? "" }],
    });
  }

  for (const clip of videos) {
    if (!isObject(clip)) continue;
    const credit = isObject(clip.credit) ? clip.credit : {};
    const sources = isObject(clip.sources) ? clip.sources : {};
    const id = text(clip.id) ?? "unnamed";
    const files: MediaFileRef[] = [{ role: "Poster", path: text(clip.poster) ?? "" }];
    if (text(sources.hd)) files.push({ role: "Video, 1080p", path: sources.hd as string });
    if (text(sources.uhd)) files.push({ role: "Video, 4K", path: sources.uhd as string });
    if (text(sources.webm)) files.push({ role: "Video, WebM", path: sources.webm as string });
    out.push({
      key: `video:${id}`,
      id,
      kind: "video",
      title: text(clip.alt) ?? id,
      width: count(clip.width),
      height: count(clip.height),
      licence: text(credit.licence) ?? "",
      author: text(credit.author) ?? "Not recorded",
      sourceUrl: text(credit.sourceUrl),
      files,
    });
  }
  return out;
}

/** The real card photos from src/data/card-examples.ts. */
export function cardEntries(module: Loose = cardModule as unknown as Loose): RawMediaEntry[] {
  const lists = [module.cardExamples, module.moreCardExamples].filter(Array.isArray) as unknown[][];
  const seen = new Set<string>();
  const out: RawMediaEntry[] = [];
  for (const card of lists.flat()) {
    if (!isObject(card)) continue;
    const id = text(card.id) ?? "unnamed";
    if (seen.has(id)) continue;
    seen.add(id);
    const name = text(card.name) ?? id;
    const set = text(card.setName);
    out.push({
      key: `card:${id}`,
      id,
      kind: "card",
      title: set ? `${name}, ${set}` : name,
      width: count(card.width),
      height: count(card.height),
      licence: CARD_LICENCE,
      author: "Not recorded",
      sourceUrl: null,
      files: [{ role: "Image", path: text(card.src) ?? "" }],
    });
  }
  return out;
}

/** Card photos used by the decorative cards in src/data/showcase-cards.ts (the `photo` field). */
export function showcaseEntries(module: Loose = showcaseModule as unknown as Loose): RawMediaEntry[] {
  const out: RawMediaEntry[] = [];
  const seen = new Set<string>();
  for (const value of Object.values(module)) {
    if (!Array.isArray(value)) continue;
    for (const card of value) {
      if (!isObject(card) || !text(card.photo)) continue;
      const file = card.photo as string;
      const id =
        file
          .split("/")
          .pop()
          ?.replace(/\.[a-z0-9]+$/i, "") || file;
      if (seen.has(id)) continue;
      seen.add(id);
      const name = text(card.name) ?? id;
      const set = text(card.setName);
      out.push({
        key: `showcase:${id}`,
        id,
        kind: "card",
        title: set ? `${name}, ${set}` : name,
        width: count(card.width),
        height: count(card.height),
        licence: CARD_LICENCE,
        author: "Not recorded",
        sourceUrl: null,
        files: [{ role: "Image", path: file }],
        dataFile: "src/data/showcase-cards.ts",
      });
    }
  }
  return out;
}

/**
 * Product photos from src/data/product-examples.ts, whatever its shape: any
 * exported list whose items have a picture (`src`, or `image.src` /
 * `photo.src`). Items without one are drawn in code and only counted.
 */
export function productEntries(module: Loose = productModule as unknown as Loose): {
  entries: RawMediaEntry[];
  drawn: number;
} {
  const entries: RawMediaEntry[] = [];
  let drawn = 0;
  const seen = new Set<string>();

  for (const value of Object.values(module)) {
    if (!Array.isArray(value)) continue;
    for (const item of value) {
      if (!isObject(item)) continue;
      const picture = [item, item.image, item.photo].find((candidate) => isObject(candidate) && text(candidate.src));
      if (!isObject(picture)) {
        drawn += 1;
        continue;
      }
      const credit = [item.credit, picture.credit, item].find(
        (candidate) => isObject(candidate) && (text(candidate.licence) || text(candidate.license)),
      );
      const creditObject: Loose = isObject(credit) ? credit : {};
      const id = text(item.id) ?? (picture.src as string);
      if (seen.has(id)) continue;
      seen.add(id);
      entries.push({
        key: `product:${id}`,
        id,
        kind: "product",
        title: text(item.title) ?? text(item.name) ?? text(creditObject.title) ?? id,
        width: count(picture.width) ?? count(item.width),
        height: count(picture.height) ?? count(item.height),
        licence: text(creditObject.licence) ?? text(creditObject.license) ?? "",
        author: text(creditObject.author) ?? text(creditObject.photographer) ?? "Not recorded",
        sourceUrl: text(creditObject.sourceUrl) ?? text(creditObject.url) ?? text(creditObject.source),
        files: [{ role: "Image", path: picture.src as string }],
      });
    }
  }
  return { entries, drawn };
}

// ---------------------------------------------------------------- which pages use what

const SOURCE_EXTENSIONS = [".ts", ".tsx", ".mts"];
/**
 * Import statements and dynamic imports. Group 1 is "type" for a type-only
 * import (which loads nothing at run time, so it is skipped); group 2 is the
 * module asked for.
 */
const IMPORT_PATTERN =
  /\b(?:import|export)\s+(type\s+)?(?:[^'";]*?\bfrom\s*)?["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)/g;
/** A component that picks single items out of a list (by id) rather than showing all of it. */
const LOOKUP_PATTERN = /\.find\(|ById\(|\b(?:photo|video)\(/;

async function listFiles(dir: string, keep: (name: string) => boolean): Promise<string[]> {
  const out: string[] = [];
  let items;
  try {
    items = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const item of items) {
    if (item.name.startsWith(".") || item.name === "node_modules") continue;
    const full = path.join(dir, item.name);
    if (item.isDirectory()) out.push(...(await listFiles(full, keep)));
    else if (item.isFile() && keep(item.name)) out.push(full);
  }
  return out;
}

/** The address a page.tsx or layout.tsx serves, or null for anything else (and for the admin area itself). */
export function routeOf(appRelative: string): string | null {
  const parts = appRelative.split(/[\\/]/);
  const file = parts.pop() ?? "";
  const base = file.replace(/\.(tsx|ts|mts|jsx|js)$/, "");
  if (base !== "page" && base !== "layout") return null;
  const segments = parts.filter((part) => !/^\(.*\)$/.test(part) && !part.startsWith("@"));
  if (segments[0] === "admin" || segments[0] === "api") return null;
  const route = `/${segments.join("/")}`;
  if (base === "page") return route;
  return route === "/" ? "Every page" : `Every page under ${route}`;
}

/** The code without its comments, so an example in a comment is not taken for real use. */
function withoutComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
}

export interface UsageIndex {
  /**
   * The public pages that show an entry: pages that load its whole list, and
   * pages that name it (by id or file path) in their code or in a component
   * they use.
   */
  pagesFor(dataFile: string, needles: readonly string[]): string[];
}

/**
 * Works out which page uses what from the source code itself.
 *
 * @param srcDir  absolute path of src/
 * @param sources every source file under src/ (absolute path) and its code
 */
export function buildUsageIndex(srcDir: string, sources: ReadonlyMap<string, string>): UsageIndex {
  const appDir = path.join(srcDir, "app");
  // The admin area (and its helpers) reads every list, and the data files name their own ids:
  // neither is the public site using a picture.
  const skipped = [path.join(appDir, "admin"), path.join(srcDir, "lib", "admin"), path.join(srcDir, "data")];
  const isSkipped = (file: string) => skipped.some((dir) => file.startsWith(dir + path.sep));

  const resolve = (spec: string, from: string): string | null => {
    let base: string;
    if (spec.startsWith("@/")) base = path.join(srcDir, spec.slice(2));
    else if (spec.startsWith(".")) base = path.resolve(path.dirname(from), spec);
    else return null;
    const candidates = [
      base,
      ...SOURCE_EXTENSIONS.map((ext) => base + ext),
      ...SOURCE_EXTENSIONS.map((ext) => path.join(base, `index${ext}`)),
    ];
    return candidates.find((candidate) => sources.has(candidate)) ?? null;
  };

  const importers = new Map<string, Set<string>>();
  const code = new Map<string, string>();
  for (const [file, raw] of sources) {
    const text = withoutComments(raw);
    code.set(file, text);
    for (const match of text.matchAll(IMPORT_PATTERN)) {
      if (match[1]) continue;
      const target = resolve(match[2] ?? match[3] ?? "", file);
      if (!target) continue;
      if (!importers.has(target)) importers.set(target, new Set());
      importers.get(target)!.add(file);
    }
  }

  /** Pages reached by walking up from these files to the pages that import them. */
  const routesFrom = (start: readonly string[], stopAt: (file: string) => boolean = () => false): Set<string> => {
    const routes = new Set<string>();
    const seen = new Set<string>();
    const queue = [...start];
    while (queue.length > 0) {
      const current = queue.shift()!;
      if (seen.has(current) || isSkipped(current)) continue;
      seen.add(current);
      if (current.startsWith(appDir + path.sep)) {
        const route = routeOf(path.relative(appDir, current));
        if (route) routes.add(route);
      }
      if (stopAt(current)) continue;
      for (const importer of importers.get(current) ?? []) queue.push(importer);
    }
    return routes;
  };

  const wholeList = new Map<string, Set<string>>();

  return {
    pagesFor(dataFile, needles) {
      if (!wholeList.has(dataFile)) {
        // Files that show the whole list. One that picks items by id is followed only through the ids it is given.
        const direct = [...(importers.get(dataFile) ?? [])].filter(
          (file) => !isSkipped(file) && !LOOKUP_PATTERN.test(code.get(file) ?? ""),
        );
        wholeList.set(dataFile, routesFrom(direct));
      }
      const quoted = needles.filter(Boolean).flatMap((needle) => [`"${needle}"`, `'${needle}'`, `\`${needle}\``]);
      const naming = [...code].filter(
        ([file, text]) => !isSkipped(file) && quoted.some((needle) => text.includes(needle)),
      );
      const routes = new Set([...wholeList.get(dataFile)!, ...routesFrom(naming.map(([file]) => file))]);
      return sortRoutes([...routes]);
    },
  };
}

function sortRoutes(routes: string[]): string[] {
  const rank = (route: string) => (route.startsWith("Every") ? 0 : route === "/" ? 1 : 2);
  return routes.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

/**
 * A hand-kept map in src/data/media.ts, if there is one, saying which page
 * shows which picture. Either shape is read: { "/about": ["palm-coast"] } or
 * { "palm-coast": ["/about"] }.
 */
/** "home" is "/", a guide slug is its guide page, any other name is "/<name>". */
function routeForPageName(name: string): string {
  if (name === "home") return "/";
  return guides.some((entry) => entry.slug === name) ? guidePath(name) : `/${name}`;
}

export function pageMapFrom(value: unknown): Map<string, string[]> | null {
  if (!isObject(value)) return null;
  const byId = new Map<string, Set<string>>();
  const add = (id: string, page: string) => {
    if (!byId.has(id)) byId.set(id, new Set());
    byId.get(id)!.add(page);
  };
  for (const [key, raw] of Object.entries(value)) {
    const values = (Array.isArray(raw) ? raw : [raw]).flatMap((item) =>
      typeof item === "string" ? [item] : isObject(item) && typeof item.id === "string" ? [item.id] : [],
    );
    for (const item of values) {
      if (key.startsWith("/")) add(item, key);
      else if (item.startsWith("/")) add(key, item);
      // pagePhotos in src/data/media.ts is keyed by page name ("sell", a guide slug) with one photo id each.
      else add(item, routeForPageName(key));
    }
  }
  return new Map([...byId].map(([id, pages]) => [id, sortRoutes([...pages])]));
}

/**
 * "Used on" for one entry, from the hand-kept map (if it names the entry) and
 * from the code. Both are added together: the map may leave out pages that
 * show every picture (the credits page), and an entry the map does not name
 * (a clip, when the map only lists photos) must not be called unused.
 */
export function combinePages(
  fromMap: readonly string[] | undefined,
  fromCode: readonly string[] | null,
): string[] | null {
  if (!fromMap) return fromCode ? [...fromCode] : null;
  return sortRoutes([...new Set([...fromMap, ...(fromCode ?? [])])]);
}

// ---------------------------------------------------------------- the server side

const MEDIA_FOLDERS = ["media", "cards", "products"];

const DEFAULT_DATA_FILE: Record<MediaKind, string> = {
  photo: "src/data/media.ts",
  video: "src/data/media.ts",
  card: "src/data/card-examples.ts",
  product: "src/data/product-examples.ts",
};

/**
 * Width and height of a WebP picture from its first 30 bytes, or null for
 * anything else. Only used where the data file does not record the size.
 */
export function webpSize(head: Uint8Array): { width: number; height: number } | null {
  if (head.length < 30) return null;
  const view = new DataView(head.buffer, head.byteOffset, head.byteLength);
  const tag = (at: number) => String.fromCharCode(...head.subarray(at, at + 4));
  if (tag(0) !== "RIFF" || tag(8) !== "WEBP") return null;
  const uint24 = (at: number) => head[at] | (head[at + 1] << 8) | (head[at + 2] << 16);
  switch (tag(12)) {
    case "VP8 ":
      return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff };
    case "VP8L": {
      const bits = view.getUint32(21, true);
      return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
    }
    case "VP8X":
      return { width: uint24(24) + 1, height: uint24(27) + 1 };
    default:
      return null;
  }
}

async function readWebpSize(file: string): Promise<{ width: number; height: number } | null> {
  const handle = await open(file, "r").catch(() => null);
  if (!handle) return null;
  try {
    const head = new Uint8Array(30);
    const { bytesRead } = await handle.read(head, 0, 30, 0);
    return webpSize(head.subarray(0, bytesRead));
  } finally {
    await handle.close();
  }
}

function mustBeAdmin(admin: AdminSession): void {
  if (!admin || admin.isAdmin !== true || !admin.userId) throw new AdminReadError("this page (no admin session)");
}

/**
 * Everything /admin/media shows. Takes the AdminSession from adminPage(), so
 * it cannot be called without having checked who is asking. Reads the disk on
 * every call (never cached), so a file added or removed shows up at once.
 */
export async function getMediaLog(admin: AdminSession): Promise<MediaLog> {
  mustBeAdmin(admin);
  const root = process.cwd();
  const publicDir = path.join(root, "public");
  const srcDir = path.join(root, "src");

  const products = productEntries();
  const raw = [...mediaEntries(), ...cardEntries(), ...showcaseEntries(), ...products.entries];

  // Sizes of every file in public/, read once. On a host with no copy of public/ (some serverless
  // set-ups serve it from elsewhere), files are not checked rather than all called missing.
  const publicExists = await stat(publicDir)
    .then((info) => info.isDirectory())
    .catch(() => false);
  const sizes = new Map<string, number>();
  if (publicExists) {
    await Promise.all(
      raw.flatMap((entry) =>
        entry.files
          .filter((file) => isPublicPath(file.path))
          .map(async (file) => {
            const full = path.join(publicDir, file.path);
            // isPublicPath already rules out "..", this is a second lock on the same door.
            if (!full.startsWith(publicDir + path.sep)) return;
            const info = await stat(full).catch(() => null);
            if (info?.isFile()) sizes.set(file.path, info.size);
          }),
      ),
    );
  }

  const publicFiles = publicExists
    ? (await Promise.all(MEDIA_FOLDERS.map((folder) => listFiles(path.join(publicDir, folder), () => true))))
        .flat()
        .map((full) => `/${path.relative(publicDir, full).split(path.sep).join("/")}`)
    : undefined;

  // Where the data gives no size in pixels, read it from the picture itself.
  if (publicExists) {
    await Promise.all(
      raw.map(async (entry) => {
        const first = entry.files[0];
        if ((entry.width && entry.height) || !first || !sizes.has(first.path)) return;
        const size = await readWebpSize(path.join(publicDir, first.path));
        if (size) Object.assign(entry, size);
      }),
    );
  }

  const pageMap = pageMapFrom((mediaModule as unknown as Loose).pagePhotos);
  const dataFileOf = (entry: RawMediaEntry) => path.join(root, entry.dataFile ?? DEFAULT_DATA_FILE[entry.kind]);
  const sourceFiles = await listFiles(srcDir, (name) => SOURCE_EXTENSIONS.some((ext) => name.endsWith(ext)));
  const usage =
    sourceFiles.length > 0
      ? buildUsageIndex(
          srcDir,
          new Map(
            await Promise.all(
              sourceFiles.map(async (file) => [file, await readFile(file, "utf8").catch(() => "")] as const),
            ),
          ),
        )
      : null;

  return buildMediaLog(raw, {
    fileSize: publicExists ? (file) => sizes.get(file) ?? null : undefined,
    pagesFor: (entry) =>
      combinePages(
        entry.kind === "photo" || entry.kind === "video" ? pageMap?.get(entry.id) : undefined,
        usage ? usage.pagesFor(dataFileOf(entry), [entry.id, ...entry.files.map((file) => file.path)]) : null,
      ),
    publicFiles,
    usageSource: pageMap ? "map" : usage ? "code" : "unknown",
    drawnCount: products.drawn,
  });
}
