// Writes src/data/media-manifest.json: the list of media files the admin
// "Media" page (/admin/media) checks against, and which pages use what.
//
//   node scripts/media/manifest.mjs           write the file
//   node scripts/media/manifest.mjs --check   only say whether it is up to date (exit code 1 if not)
//
// Why it exists: on Vercel the server cannot see public/ or src/ (they are not
// copied into the serverless function, and public/ is far too big to copy), so
// /admin/media reads this small file instead. `npm run build` runs this script
// first (the "prebuild" step in package.json), and a unit test fails when the
// committed copy is out of date.
//
// No dependencies beyond Node itself. The rules for "Used on" live here, once:
// the admin page uses these same functions under `next dev` to check live.
import { realpathSync } from "node:fs";
import { open, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Bump when the shape of the manifest changes, so an old copy is never misread. */
export const MANIFEST_VERSION = 1;

/** The folders of public/ that hold pictures and clips. */
export const MEDIA_FOLDERS = ["media", "cards", "products"];

/** Where the manifest is written, from the project folder. */
export const MANIFEST_PATH = "src/data/media-manifest.json";

const SOURCE_EXTENSIONS = [".ts", ".tsx", ".mts"];

/**
 * Import statements and dynamic imports. Group 1 is "type" for a type-only
 * import (which loads nothing at run time, so it is skipped); group 2 or 3 is
 * the module asked for.
 */
const IMPORT_PATTERN =
  /\b(?:import|export)\s+(type\s+)?(?:[^'";]*?\bfrom\s*)?["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)/g;

/**
 * pagePhotos in src/data/media.ts gives each page one photo, so a page that
 * reads it does not show the whole photo list. The admin page takes which page
 * shows which photo from pagePhotos itself (pageMapFrom in src/lib/admin/media-log.ts).
 */
const PAGE_PHOTOS = "pagePhotos";

const QUOTES = ['"', "'", "`"];

/** A name worth looking for in the code: an id or a file path. No spaces or quotes, not too long. */
const NAME_PATTERN = /^[^\s"'`\\]{1,200}$/;

/** "a\\b" on Windows becomes "a/b", so the manifest is the same on every computer. */
const posix = (file) => file.split(path.sep).join("/");

// ---------------------------------------------------------------- pure rules

/**
 * The address a page.tsx or layout.tsx serves, or null for anything else (and
 * for the admin area and API routes, which are not the public site).
 *
 * @param {string} appRelative path of the file from src/app
 * @returns {string | null}
 */
export function routeOf(appRelative) {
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

/**
 * Site-wide entries first ("Every page..."), then the home page, then the
 * rest in alphabetical order.
 *
 * @param {string[]} routes
 * @returns {string[]}
 */
export function sortRoutes(routes) {
  const rank = (route) => (route.startsWith("Every") ? 0 : route === "/" ? 1 : 2);
  return routes.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

/**
 * The code without its comments, so an example in a comment is not taken for real use.
 *
 * @param {string} code
 */
function withoutComments(code) {
  return code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
}

/**
 * Every run of text between two matching quotes ("x", 'x' or `x`). A name
 * with no quote in it appears in the code as "name" exactly when it is in this
 * set, which is far quicker than searching the code once per name.
 *
 * @param {string} code
 * @returns {Set<string>}
 */
function quotedRuns(code) {
  const runs = new Set();
  for (const quote of QUOTES) {
    let at = code.indexOf(quote);
    while (at !== -1) {
      const end = code.indexOf(quote, at + 1);
      if (end === -1) break;
      runs.add(code.slice(at + 1, end));
      at = end;
    }
  }
  return runs;
}

/**
 * The values an import statement brings in, as [name in the module, name in
 * this file]: `import { photos, photo as findPhoto, type Photo } from "..."`
 * gives [["photos", "photos"], ["photo", "findPhoto"]]. null when the
 * statement does not name them (`import * as media from "..."`, `import("...")`).
 *
 * @param {string} statement
 * @returns {[string, string][] | null}
 */
function importedNames(statement) {
  const braces = /^(?:import|export)\s*\{([^}]*)\}/.exec(statement);
  if (!braces) return null;
  return braces[1]
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part !== "" && !/^type\s/.test(part))
    .map((part) => {
      const [name, local = name] = part.split(/\s+as\s+/);
      return [name, local];
    });
}

/**
 * What a data file exports that is not a list: its functions (photo(),
 * cardAlt(), isCommonsCredit() and so on) and pagePhotos. Write a data file's
 * helpers as `export function`, so they are told apart from its lists.
 *
 * @param {string} code the data file's code, without comments
 * @returns {Set<string>}
 */
function notLists(code) {
  const names = new Set([PAGE_PHOTOS]);
  for (const match of code.matchAll(/\bexport\s+(?:async\s+)?function\s*\*?\s*([\w$]+)/g)) names.add(match[1]);
  return names;
}

/** A name, ready to go inside a regular expression. */
const literally = (name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * True when the code picks single items out of a list with `.find(`, on the
 * list itself or on another name it gives the list (`cards = cardExamples`).
 *
 * @param {string} code code without comments
 * @param {string} list the list's name in that code
 */
function picksFrom(code, list) {
  const names = [list];
  for (const match of code.matchAll(new RegExp(`([\\w$]+)\\s*=\\s*${literally(list)}(?![\\w$])`, "g"))) {
    names.push(match[1]);
  }
  return names.some((name) => new RegExp(`(?<![\\w$.])${literally(name)}\\s*\\??\\.\\s*find\\(`).test(code));
}

/**
 * Works out which public page uses what from the source code itself.
 *
 * Two ways a page counts as using an item:
 *  - it (or a component it imports) shows the item's whole list (see `showsWholeList` below);
 *  - it (or a component it imports) names the item, by id or file path, in quotes.
 * The admin area, its helpers and the data files themselves never count.
 *
 * @param {string} srcDir absolute path of src/
 * @param {ReadonlyMap<string, string>} sources every source file under src/ (absolute path) and its code
 */
export function buildUsageIndex(srcDir, sources) {
  const appDir = path.join(srcDir, "app");
  const skipped = [path.join(appDir, "admin"), path.join(srcDir, "lib", "admin"), path.join(srcDir, "data")];
  const isSkipped = (file) => skipped.some((dir) => file.startsWith(dir + path.sep));

  const resolve = (spec, from) => {
    let base;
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

  /** @type {Map<string, Set<string>>} */
  const importers = new Map();
  /**
   * What each file imports from each file, by name (see `importedNames`).
   *
   * @type {Map<string, Map<string, [string, string][] | null>>}
   */
  const importedFrom = new Map();
  /** @type {Map<string, string>} */
  const code = new Map();
  for (const [file, raw] of sources) {
    const text = withoutComments(raw);
    code.set(file, text);
    for (const match of text.matchAll(IMPORT_PATTERN)) {
      if (match[1]) continue;
      const target = resolve(match[2] ?? match[3] ?? "", file);
      if (!target) continue;
      if (!importers.has(target)) importers.set(target, new Set());
      importers.get(target).add(file);
      // Two imports from the same file add up; one that does not name its values leaves them unknown (null).
      if (!importedFrom.has(file)) importedFrom.set(file, new Map());
      const byTarget = importedFrom.get(file);
      const earlier = byTarget.has(target) ? byTarget.get(target) : [];
      const names = importedNames(match[0]);
      byTarget.set(target, earlier && names ? [...earlier, ...names] : null);
    }
  }

  /** @type {Map<string, Set<string>>} */
  const routesOfFile = new Map();
  /** Pages reached by walking up from one file to the pages that import it. */
  const routesFrom = (start) => {
    if (routesOfFile.has(start)) return routesOfFile.get(start);
    const routes = new Set();
    const seen = new Set();
    const queue = [start];
    while (queue.length > 0) {
      const current = queue.shift();
      if (seen.has(current) || isSkipped(current)) continue;
      seen.add(current);
      if (current.startsWith(appDir + path.sep)) {
        const route = routeOf(path.relative(appDir, current));
        if (route) routes.add(route);
      }
      for (const importer of importers.get(current) ?? []) queue.push(importer);
    }
    routesOfFile.set(start, routes);
    return routes;
  };

  /** @type {Map<string, Set<string>>} */
  const runs = new Map();
  for (const [file, text] of code) if (!isSkipped(file)) runs.set(file, quotedRuns(text));

  /** @type {Map<string, Set<string>>} */
  const notListsOf = new Map();

  /**
   * Whether a file shows the whole of a data file's lists. It does when it
   * imports one of the lists and does not pick single items out of it with
   * `.find(`: a file that picks items is followed only through the ids it
   * names (see `pagesNaming`). So a file that imports only the data file's
   * functions, or pagePhotos, shows no list by itself. An import that does not
   * name what it takes (`import * as media`) counts as showing everything, to be safe.
   *
   * @param {string} file absolute path of the importing file
   * @param {string} dataFile absolute path
   */
  const showsWholeList = (file, dataFile) => {
    const names = importedFrom.get(file)?.get(dataFile);
    if (!names) return true;
    if (!notListsOf.has(dataFile)) notListsOf.set(dataFile, notLists(code.get(dataFile) ?? ""));
    const skip = notListsOf.get(dataFile);
    const text = code.get(file) ?? "";
    return names.some(([name, local]) => !skip.has(name) && !picksFrom(text, local));
  };

  /**
   * Pages that show the whole of a data file's lists.
   *
   * @param {string} dataFile absolute path
   * @returns {string[]}
   */
  const pagesShowingAll = (dataFile) => {
    const routes = new Set();
    for (const file of importers.get(dataFile) ?? []) {
      if (isSkipped(file) || !showsWholeList(file, dataFile)) continue;
      for (const route of routesFrom(file)) routes.add(route);
    }
    return sortRoutes([...routes]);
  };

  /**
   * Pages whose code (or a component they use) names this id or file path in quotes.
   *
   * @param {string} name
   * @returns {string[]}
   */
  const pagesNaming = (name) => {
    if (!name || !NAME_PATTERN.test(name)) return [];
    const routes = new Set();
    for (const [file, set] of runs) {
      if (set.has(name)) for (const route of routesFrom(file)) routes.add(route);
    }
    return sortRoutes([...routes]);
  };

  return {
    pagesShowingAll,
    pagesNaming,
    /**
     * Both together: what the admin page shows as "Used on".
     *
     * @param {string} dataFile absolute path
     * @param {readonly string[]} names
     * @returns {string[]}
     */
    pagesFor(dataFile, names) {
      const routes = new Set(pagesShowingAll(dataFile));
      for (const name of names) for (const route of pagesNaming(name)) routes.add(route);
      return sortRoutes([...routes]);
    },
  };
}

/**
 * Width and height of a WebP picture from its first 30 bytes, or null for
 * anything else.
 *
 * @param {Uint8Array} head
 * @returns {{ width: number; height: number } | null}
 */
export function webpSize(head) {
  if (head.length < 30) return null;
  const view = new DataView(head.buffer, head.byteOffset, head.byteLength);
  const tag = (at) => String.fromCharCode(...head.subarray(at, at + 4));
  if (tag(0) !== "RIFF" || tag(8) !== "WEBP") return null;
  const uint24 = (at) => head[at] | (head[at + 1] << 8) | (head[at + 2] << 16);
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

// ---------------------------------------------------------------- reading the disk

/**
 * Every file under a folder (skipping hidden ones and node_modules), as absolute paths.
 *
 * @param {string} dir
 * @param {(name: string) => boolean} keep
 * @returns {Promise<string[]>}
 */
async function listFiles(dir, keep) {
  const out = [];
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

/** @param {string} file */
async function readWebpSize(file) {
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

/**
 * @typedef {{ bytes: number; width?: number; height?: number }} ManifestFile
 * @typedef {{
 *   version: number;
 *   folders: string[];
 *   files: Record<string, ManifestFile>;
 *   usage: { wholeList: Record<string, string[]>; named: Record<string, string[]> };
 * }} MediaManifest
 */

/**
 * Builds the manifest from the project folder. Reads public/media,
 * public/cards, public/products and src/; writes nothing.
 *
 * @param {string} root the project folder
 * @returns {Promise<MediaManifest>}
 */
export async function buildManifest(root) {
  const publicDir = path.join(root, "public");
  const srcDir = path.join(root, "src");

  // Every media file with its size, and its size in pixels when it is a WebP picture.
  const mediaFiles = (
    await Promise.all(MEDIA_FOLDERS.map((folder) => listFiles(path.join(publicDir, folder), () => true)))
  )
    .flat()
    .map((full) => ({ full, site: `/${posix(path.relative(publicDir, full))}` }))
    .sort((a, b) => (a.site < b.site ? -1 : a.site > b.site ? 1 : 0));
  /** @type {Record<string, ManifestFile>} */
  const files = {};
  for (const { full, site } of mediaFiles) {
    const info = await stat(full);
    const size = site.toLowerCase().endsWith(".webp") ? await readWebpSize(full) : null;
    files[site] = size ? { bytes: info.size, width: size.width, height: size.height } : { bytes: info.size };
  }

  // The source code, read once.
  const sourceFiles = (await listFiles(srcDir, (name) => SOURCE_EXTENSIONS.some((ext) => name.endsWith(ext)))).sort();
  const sources = new Map(await Promise.all(sourceFiles.map(async (file) => [file, await readFile(file, "utf8")])));
  const index = buildUsageIndex(srcDir, sources);

  // The lists live in src/data. Pages that show a whole list, per data file.
  const dataDir = path.join(srcDir, "data");
  const dataFiles = sourceFiles.filter((file) => file.startsWith(dataDir + path.sep));
  /** @type {Record<string, string[]>} */
  const wholeList = {};
  for (const file of dataFiles) wholeList[posix(path.relative(root, file))] = index.pagesShowingAll(file);

  // Names a page could use to pick one item: every quoted word in the data files
  // (that covers every id), every media file's path, and its name without the
  // folder and extension (the decorative cards are known by that).
  const names = new Set();
  for (const file of dataFiles) {
    for (const run of quotedRuns(withoutComments(sources.get(file) ?? ""))) if (NAME_PATTERN.test(run)) names.add(run);
  }
  for (const { site } of mediaFiles) {
    names.add(site);
    names.add(path.posix.basename(site).replace(/\.[a-z0-9]+$/i, ""));
  }
  /** @type {Record<string, string[]>} */
  const named = {};
  for (const name of [...names].sort()) {
    const routes = index.pagesNaming(name);
    // Only names some page uses are kept, so the file stays small.
    if (routes.length > 0) named[name] = routes;
  }

  return { version: MANIFEST_VERSION, folders: [...MEDIA_FOLDERS], files, usage: { wholeList, named } };
}

const PRINT_WIDTH = 120;

/**
 * JSON laid out the way Prettier lays it out (objects open, a short list on
 * one line), so running `npm run format` never changes the file and the build
 * never changes it back.
 *
 * @param {unknown} value
 * @param {number} depth
 * @param {number} used characters already on the line before this value
 * @returns {string}
 */
function layout(value, depth, used) {
  const pad = "  ".repeat(depth + 1);
  const close = "  ".repeat(depth);
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    const flat = value.every((item) => item === null || typeof item !== "object");
    // Room for the trailing comma Prettier counts after a list inside a list or object.
    const inline = `[${value.map((item) => JSON.stringify(item)).join(", ")}]`;
    if (flat && used + inline.length + 1 <= PRINT_WIDTH) return inline;
    return `[\n${value.map((item) => pad + layout(item, depth + 1, pad.length)).join(",\n")}\n${close}]`;
  }
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value);
    if (entries.length === 0) return "{}";
    const lines = entries.map(([key, item]) => {
      const start = `${pad}${JSON.stringify(key)}: `;
      return start + layout(item, depth + 1, start.length);
    });
    return `{\n${lines.join(",\n")}\n${close}}`;
  }
  return JSON.stringify(value);
}

/**
 * The manifest as it is written to disk, with a final newline.
 *
 * @param {MediaManifest} manifest
 */
export function serializeManifest(manifest) {
  return `${layout(manifest, 0, 0)}\n`;
}

// ---------------------------------------------------------------- run from the command line

/**
 * @param {string} a
 * @param {string} b
 */
function sameContents(a, b) {
  try {
    return JSON.stringify(JSON.parse(a)) === JSON.stringify(JSON.parse(b));
  } catch {
    return false;
  }
}

async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const target = path.join(root, MANIFEST_PATH);
  const fresh = serializeManifest(await buildManifest(root));
  const current = await readFile(target, "utf8").catch(() => null);

  if (process.argv.includes("--check")) {
    // Only the contents count here, not the layout.
    const upToDate = current !== null && sameContents(current, fresh);
    console.log(
      upToDate
        ? `${MANIFEST_PATH} is up to date.`
        : `${MANIFEST_PATH} is out of date: run node scripts/media/manifest.mjs`,
    );
    process.exitCode = upToDate ? 0 : 1;
    return;
  }
  if (current === fresh) {
    console.log(`${MANIFEST_PATH} is already up to date.`);
    return;
  }
  // Written even when the old file is broken or missing: the build must never stop here.
  await writeFile(target, fresh);
  const count = Object.keys(JSON.parse(fresh).files).length;
  console.log(`Wrote ${MANIFEST_PATH} (${count} media files).`);
}

/** True when Node was started with this file, also when it was reached through a symlinked folder. */
function isRunDirectly() {
  if (!process.argv[1]) return false;
  try {
    // Node gives this module its real path, so compare real paths: otherwise a symlinked
    // checkout would skip main() and `--check` would quietly pass.
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

// Only when run as `node scripts/media/manifest.mjs`, never when imported (by a test or the admin page).
if (isRunDirectly()) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
