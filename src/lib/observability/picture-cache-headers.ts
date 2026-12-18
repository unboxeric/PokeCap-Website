/**
 * How long visitors' browsers may keep the pictures and video clips in public/.
 *
 * Files in public/ go out with "max-age=0", which tells a browser to ask the
 * server again before it shows a picture it already has. On pokecap.ca the
 * smaller copies that next/image makes were sent the same way, even with
 * minimumCacheTTL set in next.config.ts, so a returning visitor's browser
 * asked again for nearly every picture on every page.
 *
 * The rules below let a browser keep each file for a week, and for one day
 * after that show the copy it has while it checks for a newer one.
 *
 * The catch: a changed picture needs a new file name. A browser that already
 * has the old file keeps showing it for up to a week, and the copies next/image
 * makes can be kept longer (see minimumCacheTTL in next.config.ts).
 *
 * public/brand is left out on purpose: `npm run brand:assets` remakes those
 * files under the same names, and the logo the pages show is imported in code,
 * which already gives it a hashed name and a year-long cache.
 *
 * Like security-headers.ts, this is plain data, so it can be unit tested and
 * read on its own. next.config.ts adds these rules after the security headers.
 */

import type { HeaderRule } from "./security-headers";

/** The folders in public/ these rules cover: scenery photos and clips, card photos, sealed product photos. */
export const PICTURE_FOLDERS = ["/media", "/cards", "/products"] as const;

/** Lengths of time in seconds, the unit Cache-Control uses. */
const ONE_DAY = 60 * 60 * 24;
const ONE_WEEK = 7 * ONE_DAY;

/** Sent with every file in those folders. */
export const PICTURE_CACHE_CONTROL = `public, max-age=${ONE_WEEK}, stale-while-revalidate=${ONE_DAY}`;

/**
 * The `headers()` rules for next.config.ts. There are none under `next dev`,
 * so a picture you swap while working on the site shows up when you reload.
 */
export function pictureCacheHeaderRules({ isDev }: { isDev: boolean }): HeaderRule[] {
  if (isDev) return [];
  return PICTURE_FOLDERS.map((folder) => ({
    // ":path*" is everything inside the folder, subfolders included (such as public/cards/graded).
    source: `${folder}/:path*`,
    headers: [{ key: "Cache-Control", value: PICTURE_CACHE_CONTROL }],
  }));
}
