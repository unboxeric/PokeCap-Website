// The photo entries below were generated from the files in public/media/photos
// (sources in scripts/media/sources.json). Add your own entries by hand in the same shape.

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

export const photos: readonly Photo[] = [
  {
    id: "tropical-beach-waves",
    src: "/media/photos/tropical-beach-waves.webp",
    width: 3840,
    height: 2560,
    alt: "Waves roll onto a sandy beach, seen from above past a palm frond.",
    blurDataURL:
      "data:image/webp;base64,UklGRmgAAABXRUJQVlA4IFwAAAAQAgCdASoQAAsAA4BaJaACdAEfBLMaIOUgAP7kCr56KSg4AL1ANI+1blqYVFsBrtDWIEQWqHJH9DCErKdXw+5gzkQazyYU7Q0cIEQs/LpV5Vo9RHcvs3++Z0yAAA==",
    credit: {
      title: "Tropical-beach",
      author: "Brodie Vissers",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Tropical-beach.jpg",
      licence: "CC0",
    },
    tags: ["ocean", "beach", "island"],
    colour: "rgb(200 216 216)",
  },
  {
    id: "palm-coast",
    src: "/media/photos/palm-coast.webp",
    width: 3840,
    height: 2560,
    alt: "A palm-lined coast curves along a calm blue sea under a clear sky.",
    blurDataURL:
      "data:image/webp;base64,UklGRlIAAABXRUJQVlA4IEYAAAAQAgCdASoQAAsAA4BaJagCdAEWT87CebnwAPzd4AsjZQtovgiyTtXfy15WXD9vye7W/1JqJzS0ccF5Xm5NOityZx5WxmAA",
    credit: {
      title: "Punta-Tuna-Beach-High-Shot",
      author: "BrickLightning",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Punta-Tuna-Beach-High-Shot.jpg",
      licence: "CC0",
    },
    tags: ["ocean", "beach", "island", "tall-ok"],
    colour: "rgb(8 8 8)",
  },
  {
    id: "beach-through-trees",
    src: "/media/photos/beach-through-trees.webp",
    width: 3840,
    height: 2560,
    alt: "A quiet sandy cove seen from the shade of overhanging trees.",
    blurDataURL:
      "data:image/webp;base64,UklGRmwAAABXRUJQVlA4IGAAAAAwAgCdASoQAAsAA4BaJQBdgMXS4IekAbC0MAD+81NyhJxHXpygEEF5zMejaOYY2I4WlglhIxVYptTn7HoMq0lExXhRXL++vlu/1x9W0m+cOryR2IT8I2eeGFsFfCMB8AA=",
    credit: {
      title: "Brush and Beach (33291885250)",
      author: "Neil Dalphin",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Brush_and_Beach_(33291885250).jpg",
      licence: "CC0",
    },
    tags: ["beach", "ocean", "island"],
    colour: "rgb(8 8 8)",
  },
  {
    id: "forest-waterfall",
    src: "/media/photos/forest-waterfall.webp",
    width: 3840,
    height: 2560,
    alt: "A small waterfall drops into a pool among mossy branches and bright green leaves.",
    blurDataURL:
      "data:image/webp;base64,UklGRm4AAABXRUJQVlA4IGIAAADQAQCdASoQAAsAA4BaJbAAAgOxCmbn4AD+cweRjcJgxU/nzXPgS8Kes2XmM4BkZvPquA5rWFEffhZMa07g+EqOLGQVGZwVEJn+GKwH3FX7ysVXOuBtSc6H/YLlf/BiBCwAAA==",
    credit: {
      title: "Butte Creek Waterfall, Oregon (31900065663)",
      author: "Bonnie from United States",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Butte_Creek_Waterfall%2C_Oregon_(31900065663).jpg",
      licence: "CC0",
    },
    tags: ["waterfall", "forest", "tall-ok"],
    colour: "rgb(24 24 24)",
  },
  {
    id: "fern-stream",
    src: "/media/photos/fern-stream.webp",
    width: 3840,
    height: 2560,
    alt: "A stream runs over rocks between tree ferns, with a waterfall in the distance.",
    blurDataURL:
      "data:image/webp;base64,UklGRlgAAABXRUJQVlA4IEwAAADwAQCdASoQAAsAA4BaJZgC7AC9Lb52D7AA/ubMidgTQ90JnE/XChhHMpExdnKSg3NIob9gB1nmQvNeWrg166jPxX663/UpOvamAAAA",
    credit: {
      title: "Blue stream with a waterfall (Unsplash)",
      author: "Steve Bittinger sbittinger",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Blue_stream_with_a_waterfall_(Unsplash).jpg",
      licence: "CC0",
    },
    tags: ["waterfall", "forest"],
    colour: "rgb(8 8 8)",
  },
  {
    id: "tall-waterfall",
    src: "/media/photos/tall-waterfall.webp",
    width: 3840,
    height: 2563,
    alt: "A tall waterfall pours down a cliff into a pool beside a bright green slope.",
    blurDataURL:
      "data:image/webp;base64,UklGRnIAAABXRUJQVlA4IGYAAAAwAgCdASoQAAsAA4BaJZgCdAECwOG1XcGAQAD8NrETSjmmOzjxCsuIEZTd8lAy8Lzo9TcVXXZO5QakxLno+2O9TSJSDvq2wT7NoJN9Dbii09jWAyJapH6/UwzLqu/2b/oRrdtIAAA=",
    credit: {
      title: "Charming forest waterfall (Unsplash)",
      author: "Nathan Anderson nathananderson",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Charming_forest_waterfall_(Unsplash).jpg",
      licence: "CC0",
    },
    tags: ["waterfall", "forest", "mountain"],
    colour: "rgb(8 8 8)",
  },
];

/**
 * Ambient clips. These two are slow camera drifts rendered from the CC0 photos
 * above with ffmpeg, because stock footage could not be downloaded. They carry
 * the photo's own credit. Replace them with real footage whenever you like.
 */
export const videos: readonly VideoClip[] = [
  {
    id: "waves-drift",
    poster: "/media/videos/waves-drift-poster.webp",
    width: 3840,
    height: 2160,
    seconds: 12,
    sources: { hd: "/media/videos/waves-drift-1080.mp4", uhd: "/media/videos/waves-drift-2160.mp4" },
    alt: "A slow drift over waves rolling onto a sandy beach.",
    credit: photo("tropical-beach-waves").credit,
    tags: ["ocean", "beach", "island"],
  },
  {
    id: "waterfall-drift",
    poster: "/media/videos/waterfall-drift-poster.webp",
    width: 3840,
    height: 2160,
    seconds: 12,
    sources: { hd: "/media/videos/waterfall-drift-1080.mp4", uhd: "/media/videos/waterfall-drift-2160.mp4" },
    alt: "A slow drift across a small waterfall among mossy branches.",
    credit: photo("forest-waterfall").credit,
    tags: ["waterfall", "forest"],
  },
];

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
