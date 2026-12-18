/*
 * Small, DOM-free helpers shared by the media components (MediaImage,
 * BackgroundVideo, PhotoBand, Lightbox), the product photos and the credits
 * page. Kept apart so they can be tested on their own.
 *
 * Client Components import this file, so it must stay light: it takes only
 * TYPES from the media list (they vanish when the code is built), never the
 * list itself. Looking an entry up by its id is in media-lookup.ts, for
 * Server Components only.
 */
import type { MediaCredit, VideoClip } from "@/data/media";

/** "Photo: Jane Doe (CC0)". The licence is always shown, because that is what lets us use the file. */
export function creditLine(credit: MediaCredit, kind: "Photo" | "Video" = "Photo"): string {
  return `${kind}: ${credit.author} (${credit.licence})`;
}

/** A link from the media list is shown only if it is a plain https address. */
export function safeSourceUrl(url: string): string | null {
  try {
    return new URL(url).protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

export interface ViewerHints {
  /** Width of the browser window in CSS pixels. */
  viewportWidth: number;
  /** window.devicePixelRatio. */
  devicePixelRatio: number;
  /** The visitor switched on data saver. */
  saveData: boolean;
  /** "slow-2g", "2g", "3g" or "4g" where the browser says; undefined elsewhere. */
  effectiveType?: string;
}

/**
 * Which file of a clip to play. The 4K (2160p) file is several times larger
 * than the 1080p one, so it is only chosen when the screen can actually show
 * the extra detail AND nothing suggests a slow or metered connection.
 */
export function pickVideoQuality(hints: ViewerHints): "hd" | "uhd" {
  const slow = hints.saveData || ["slow-2g", "2g", "3g"].includes(hints.effectiveType ?? "");
  if (slow) return "hd";
  const bigWindow = hints.viewportWidth >= 1920;
  const manyPixels = hints.viewportWidth * hints.devicePixelRatio >= 3000;
  return bigWindow || manyPixels ? "uhd" : "hd";
}

export interface VideoSource {
  src: string;
  type: string;
}

/** The <source> list for a clip, best format first. The WebM, when there is one, is a lighter 1080p file. */
export function videoSources(clip: VideoClip, quality: "hd" | "uhd"): VideoSource[] {
  if (quality === "uhd") return [{ src: clip.sources.uhd, type: "video/mp4" }];
  const sources: VideoSource[] = [];
  if (clip.sources.webm) sources.push({ src: clip.sources.webm, type: "video/webm" });
  sources.push({ src: clip.sources.hd, type: "video/mp4" });
  return sources;
}

/** How dark the gradient over a photo or video is, and where it sits. */
export type Scrim = "none" | "bottom" | "top" | "left" | "full";

/**
 * Scrim classes. Each gradient is a solid 85% ink for its first third (30 to
 * 35% of the box), which keeps white or paper text above 4.5:1 even over a
 * pure white frame, and only then fades out. Text must stay inside that dark
 * third; anything longer belongs on a solid panel (see PhotoBand) or on "full".
 */
export const scrimClass: Record<Scrim, string> = {
  none: "",
  bottom: "bg-linear-to-t from-ink/85 from-30% via-ink/50 via-60% to-transparent",
  top: "bg-linear-to-b from-ink/85 from-30% via-ink/50 via-60% to-transparent",
  left: "bg-linear-to-r from-ink/85 from-35% via-ink/50 via-65% to-transparent",
  full: "bg-ink/78",
};
