// GENERATED FILE. Do not edit by hand: change scripts/media/sources.json and run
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
  licence: "Public domain" | "CC0";
}

export interface Photo {
  id: string;
  /** Path under public/. 3840 pixels wide (4K). */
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

export const photos: readonly Photo[] = [];

export const videos: readonly VideoClip[] = [];

/** Look a photo up by id. Throws on an unknown id, so a typo fails the build. */
export function photo(id: string): Photo {
  const found = photos.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown photo "${id}". See src/data/media.ts for the list.`);
  return found;
}

/** Look a video clip up by id. Throws on an unknown id, so a typo fails the build. */
export function video(id: string): VideoClip {
  const found = videos.find((item) => item.id === id);
  if (!found) throw new Error(`Unknown video "${id}". See src/data/media.ts for the list.`);
  return found;
}
