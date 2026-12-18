import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { pagePhotos, photos, videos, type VideoClip } from "@/data/media";
import { buildUsageIndex } from "../../../scripts/media/manifest.mjs";

/*
 * public/media holds only what the site shows. A file no page shows does
 * nothing for visitors: it makes every deployment bigger, and /credits (built
 * from the same list) would credit a photo the site never shows. Four photos
 * and a clip were removed for that reason; these tests stop the folder filling
 * up again with files nobody sees.
 *
 * A photo counts as shown when pagePhotos gives it to a page, or when a page
 * (or a component it uses) picks it by id. A clip counts as shown when a page
 * picks it by id. The one exception is the photo a shown clip was made from:
 * the clip carries that photo's credit (see src/data/media.ts), so its entry
 * and file stay even though no page shows the photo itself.
 */

const ROOT = process.cwd();
const SRC = path.join(ROOT, "src");

/** Every .ts/.tsx/.mts file under src/, with its code, the way scripts/media/manifest.mjs reads them. */
async function sourcesUnder(dir: string, out = new Map<string, string>()): Promise<Map<string, string>> {
  for (const item of await readdir(dir, { withFileTypes: true })) {
    if (item.name.startsWith(".") || item.name === "node_modules") continue;
    const full = path.join(dir, item.name);
    if (item.isDirectory()) await sourcesUnder(full, out);
    else if (/\.(ts|tsx|mts)$/.test(item.name)) out.set(full, await readFile(full, "utf8"));
  }
  return out;
}

/** The files in public/media/<folder>, as the paths the site uses ("/media/photos/a.webp"). Hidden files are skipped. */
async function filesIn(folder: "photos" | "videos"): Promise<string[]> {
  const names = await readdir(path.join(ROOT, "public", "media", folder));
  return names
    .filter((name) => !name.startsWith("."))
    .map((name) => `/media/${folder}/${name}`)
    .sort();
}

/** The poster and every version of a clip. */
function clipFiles(clip: VideoClip): string[] {
  return [clip.poster, clip.sources.hd, clip.sources.uhd, clip.sources.webm].filter(
    (file): file is string => typeof file === "string",
  );
}

/** Public pages whose code (or a component they use) names the id or one of the file paths. */
let pagesNaming: (names: readonly string[]) => string[];

beforeAll(async () => {
  const index = buildUsageIndex(SRC, await sourcesUnder(SRC));
  pagesNaming = (names) => [...new Set(names.flatMap((name) => index.pagesNaming(name)))];
});

describe("public/media", () => {
  it("holds exactly the photo files in the media list", async () => {
    expect(await filesIn("photos")).toEqual(photos.map((item) => item.src).sort());
  });

  it("holds exactly the clip files in the media list", async () => {
    expect(await filesIn("videos")).toEqual(videos.flatMap(clipFiles).sort());
  });
});

/** True when some page shows the clip. */
const isShownClip = (clip: VideoClip) => pagesNaming([clip.id, ...clipFiles(clip)]).length > 0;

// If one of these fails, the list names what no page shows: give it a page
// (pagePhotos, for a photo), or remove it as scripts/media/README.md explains
// under "Removing one". A spare kept for later belongs outside public/.
describe("the media list (src/data/media.ts)", () => {
  it("has only clips that some page shows", () => {
    expect(videos.filter((clip) => !isShownClip(clip)).map((clip) => clip.id)).toEqual([]);
  });

  it("has only photos that some page shows, or that a shown clip was made from", () => {
    const givenToAPage = new Set(Object.values(pagePhotos));
    const madeIntoAShownClip = (sourceUrl: string) =>
      videos.some((clip) => clip.credit.sourceUrl === sourceUrl && isShownClip(clip));
    const unshown = photos.filter(
      (item) =>
        !givenToAPage.has(item.id) &&
        pagesNaming([item.id, item.src]).length === 0 &&
        !madeIntoAShownClip(item.credit.sourceUrl),
    );
    expect(unshown.map((item) => item.id)).toEqual([]);
  });
});
