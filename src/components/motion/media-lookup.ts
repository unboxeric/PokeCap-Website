/*
 * Finds an entry of the media list (src/data/media.ts) from its id, for the
 * media components that run on the server (MediaImage and PhotoBand).
 *
 * Importing this file brings the whole media list with it: every photo, its
 * blurred preview and its credit. That costs nothing on the server, but a
 * Client Component (a file that starts with "use client") must not import it,
 * or the list would be sent to every visitor's browser. A Client Component
 * takes the entry itself as a prop instead (see BackgroundVideo).
 */
import { photo as photoById, video as videoById, type Photo, type VideoClip } from "@/data/media";

/** Components accept either an entry from the media list or just its id. */
export function resolvePhoto(source: Photo | string): Photo {
  return typeof source === "string" ? photoById(source) : source;
}

export function resolveVideo(source: VideoClip | string): VideoClip {
  return typeof source === "string" ? videoById(source) : source;
}
