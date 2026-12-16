import "server-only";
import path from "node:path";
import { pathToFileURL } from "node:url";
import * as cardModule from "@/data/card-examples";
import * as mediaModule from "@/data/media";
import * as showcaseModule from "@/data/showcase-cards";
// Imported as a whole module and read defensively: the product list changes
// shape from time to time (drawn today, perhaps photos later).
import * as productModule from "@/data/product-examples";
// The list of files in public/ and of which page uses what, made at build time (scripts/media/manifest.mjs).
import savedManifest from "@/data/media-manifest.json";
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
 * Which files exist, and which page uses what, come from the media manifest
 * (src/data/media-manifest.json), made at build time by
 * scripts/media/manifest.mjs, because a deployed server cannot see public/.
 *
 * Read-only: nothing here changes a file. The work is split in two so it can
 * be tested without a disk: `buildMediaLog()` is pure and takes its file and
 * page lookups as arguments; `getMediaLog()` supplies the real ones from the manifest.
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

/**
 * What product photos the owner supplied are shown under (credit `{ kind: "owner" }`
 * in src/data/product-examples.ts, such as the graded case photos). Like card
 * photos, they have no source page to link to.
 */
export const SUPPLIED_LICENCE = "Supplied by PokeCap, shown as an example";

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
  /** A photo the owner supplied: no source link is expected, as with card photos. */
  supplied?: boolean;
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
    /** Entries (other than card photos and photos the owner supplied) with no https source link. */
    badSourceLinks: number;
  };
  /** False when there was nothing to check the files against (so no file was called missing). */
  filesChecked: boolean;
  /** Files in the media folders of public/ that no entry lists. Null when not checked. */
  unlisted: string[] | null;
  /** Sealed products and graded cases drawn in code: shown on the site, but with no file to log. */
  drawnCount: number;
  /** Where "Used on" came from: a hand-kept map in media.ts, the code itself, or nowhere. */
  usageSource: "map" | "code" | "unknown";
  /** What the files were checked against: the manifest saved with the site, the disk itself (next dev only), or nothing. */
  checkedFrom: "manifest" | "live" | "none";
  /** True under next dev when the disk no longer matches the saved manifest (it needs making again). */
  manifestOutOfDate: boolean;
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
 *  - Product photos: those, plus CC BY and CC BY-SA (credited), and photos
 *    the owner supplied (SUPPLIED_LICENCE).
 *  - Card photos: the card rule (the owner's chosen examples), and nothing else.
 * Anything "NC" (non-commercial) or "ND" (no changes) is never allowed.
 */
export function isLicenceAllowed(kind: MediaKind, licence: string): boolean {
  const value = normalise(licence);
  if (kind === "card") return licence === CARD_LICENCE;
  const free = PUBLIC_DOMAIN.test(value) || CC0.test(value) || OWN.test(value);
  if (kind === "product") return free || licence === SUPPLIED_LICENCE || CC_BY.test(value) || CC_BY_SA.test(value);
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
  checkedFrom?: MediaLog["checkedFrom"];
  manifestOutOfDate?: boolean;
}

/** A path that safely names a file inside public/: starts with one "/", no "..", no address. */
export function isPublicPath(value: string): boolean {
  if (!value.startsWith("/") || value.startsWith("//")) return false;
  if (value.includes("\\") || value.includes("\0")) return false;
  return !value.split("/").some((part) => part === "..");
}

export function buildMediaLog(raw: readonly RawMediaEntry[], lookups: MediaLogLookups = {}): MediaLog {
  const {
    fileSize,
    pagesFor,
    publicFiles,
    usageSource = "unknown",
    drawnCount = 0,
    checkedFrom = fileSize ? "live" : "none",
    manifestOutOfDate = false,
  } = lookups;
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
    // Card photos and photos the owner supplied carry no source page; everything else must link to where it came from.
    if (item.kind !== "card" && !item.supplied && !sourceUrl) {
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
    checkedFrom,
    manifestOutOfDate,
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
 * `photo.src`). Items without one are drawn in code and only counted. An
 * item whose credit is `{ kind: "owner" }` was supplied by the owner: it is
 * logged under SUPPLIED_LICENCE, with no source link expected.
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
      const supplied = isObject(item.credit) && item.credit.kind === "owner";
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
        licence: supplied ? SUPPLIED_LICENCE : (text(creditObject.licence) ?? text(creditObject.license) ?? ""),
        author: supplied
          ? "Supplied by PokeCap"
          : (text(creditObject.author) ?? text(creditObject.photographer) ?? "Not recorded"),
        sourceUrl: supplied
          ? null
          : (text(creditObject.sourceUrl) ?? text(creditObject.url) ?? text(creditObject.source)),
        files: [{ role: "Image", path: picture.src as string }],
        ...(supplied ? { supplied: true } : {}),
      });
    }
  }
  return { entries, drawn };
}

// ---------------------------------------------------------------- which pages use what

/** Site-wide entries first ("Every page..."), then the home page, then A to Z. Same order as scripts/media/manifest.mjs. */
export function sortRoutes(routes: string[]): string[] {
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
 * The media manifest (src/data/media-manifest.json), checked and ready to
 * look things up in. Written by scripts/media/manifest.mjs, which `npm run
 * build` runs first; see that script for why it exists.
 */
export interface MediaManifest {
  /** Every file in the media folders of public/, by site path ("/cards/a.webp"). */
  files: ReadonlyMap<string, { bytes: number; width: number | null; height: number | null }>;
  /** Data file (from the project folder) to the pages that show all of its lists. */
  wholeList: ReadonlyMap<string, readonly string[]>;
  /** An id or file path to the pages whose code names it. */
  named: ReadonlyMap<string, readonly string[]>;
}

const MANIFEST_VERSION = 1;

const isRoute = (value: unknown): value is string =>
  typeof value === "string" && (value.startsWith("/") || value.startsWith("Every page")) && value.length <= 300;

function routeLists(value: unknown): Map<string, readonly string[]> | null {
  if (!isObject(value)) return null;
  const out = new Map<string, readonly string[]>();
  for (const [key, routes] of Object.entries(value)) {
    if (!Array.isArray(routes) || !routes.every(isRoute)) return null;
    out.set(key, routes);
  }
  return out;
}

/**
 * The manifest, or null when it is missing, from an older version of the
 * script, or not in the expected shape. Every file path must be a safe path
 * inside one of the media folders, since it may end up as a thumbnail.
 */
export function readManifest(value: unknown): MediaManifest | null {
  if (!isObject(value) || value.version !== MANIFEST_VERSION || !isObject(value.files) || !isObject(value.usage)) {
    return null;
  }
  const files = new Map<string, { bytes: number; width: number | null; height: number | null }>();
  for (const [file, info] of Object.entries(value.files)) {
    const inMediaFolder = MEDIA_FOLDERS.some((folder) => file.startsWith(`/${folder}/`));
    if (!isPublicPath(file) || !inMediaFolder || !isObject(info)) return null;
    if (typeof info.bytes !== "number" || !Number.isFinite(info.bytes) || info.bytes < 0) return null;
    files.set(file, { bytes: info.bytes, width: count(info.width), height: count(info.height) });
  }
  const wholeList = routeLists(value.usage.wholeList);
  const named = routeLists(value.usage.named);
  if (!wholeList || !named) return null;
  return { files, wholeList, named };
}

/** "Used on" from the manifest: pages that show the entry's whole list, plus pages that name it. */
export function pagesFromManifest(manifest: MediaManifest, dataFile: string, names: readonly string[]): string[] {
  const routes = new Set(manifest.wholeList.get(dataFile) ?? []);
  for (const name of names) for (const route of manifest.named.get(name) ?? []) routes.add(route);
  return sortRoutes([...routes]);
}

/**
 * Builds the manifest afresh from the disk. Only ever under `next dev`: a
 * deployed server has no public/ or src/ to read. The script is loaded as
 * plain Node (not bundled) so the build never pulls the disk scan, or the
 * folders it reads, into the server code.
 */
async function liveManifest(): Promise<unknown> {
  if (process.env.NODE_ENV !== "development") return null;
  const root = process.cwd();
  const script = pathToFileURL(path.join(root, "scripts", "media", "manifest.mjs")).href;
  const core = (await import(/* turbopackIgnore: true */ /* webpackIgnore: true */ script)) as {
    buildManifest: (root: string) => Promise<unknown>;
  };
  return core.buildManifest(root);
}

function mustBeAdmin(admin: AdminSession): void {
  if (!admin || admin.isAdmin !== true || !admin.userId) throw new AdminReadError("this page (no admin session)");
}

/**
 * Everything /admin/media shows. Takes the AdminSession from adminPage(), so
 * it cannot be called without having checked who is asking.
 *
 * Files and "Used on" come from the manifest that is saved with the site, so
 * the page works the same on Vercel as on a computer. Under `next dev` the
 * disk is also read on every call, and when it no longer matches the saved
 * manifest (a photo was just added, say) the fresh reading is used and the
 * page says the manifest needs updating.
 */
export async function getMediaLog(admin: AdminSession): Promise<MediaLog> {
  mustBeAdmin(admin);

  const saved = readManifest(savedManifest);
  let manifest = saved;
  let checkedFrom: MediaLog["checkedFrom"] = saved ? "manifest" : "none";
  let manifestOutOfDate = false;

  const liveRaw = await liveManifest().catch(() => null);
  if (liveRaw !== null && JSON.stringify(liveRaw) !== JSON.stringify(savedManifest)) {
    const live = readManifest(liveRaw);
    if (live) {
      manifest = live;
      checkedFrom = "live";
      manifestOutOfDate = true;
    }
  }

  const products = productEntries();
  const raw = [...mediaEntries(), ...cardEntries(), ...showcaseEntries(), ...products.entries];

  // Where the data gives no size in pixels, take it from the picture itself (recorded in the manifest).
  if (manifest) {
    for (const entry of raw) {
      const first = entry.files[0] && manifest.files.get(entry.files[0].path);
      if (!(entry.width && entry.height) && first?.width && first.height) {
        Object.assign(entry, { width: first.width, height: first.height });
      }
    }
  }

  const pageMap = pageMapFrom((mediaModule as unknown as Loose).pagePhotos);
  const dataFileOf = (entry: RawMediaEntry) => entry.dataFile ?? DEFAULT_DATA_FILE[entry.kind];

  return buildMediaLog(raw, {
    fileSize: manifest ? (file) => manifest.files.get(file)?.bytes ?? null : undefined,
    pagesFor: (entry) =>
      combinePages(
        entry.kind === "photo" || entry.kind === "video" ? pageMap?.get(entry.id) : undefined,
        manifest
          ? pagesFromManifest(manifest, dataFileOf(entry), [entry.id, ...entry.files.map((file) => file.path)])
          : null,
      ),
    publicFiles: manifest ? [...manifest.files.keys()] : undefined,
    usageSource: pageMap ? "map" : manifest ? "code" : "unknown",
    drawnCount: products.drawn,
    checkedFrom,
    manifestOutOfDate,
  });
}
