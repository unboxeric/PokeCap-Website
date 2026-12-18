"use client";

/*
 * BackgroundVideo: a silent, looping clip from the media list
 * (src/data/media.ts) used as atmosphere behind or beside content.
 *
 * Props:
 *   clip         the entry from the media list itself, not its id: this is a
 *                Client Component, and looking an id up would bring the whole
 *                list to the browser. Look it up on the server first, as
 *                PhotoBand does (resolveVideo in media-lookup.ts).
 *   fill?        false (default): the component is its own box, shaped by
 *                `ratio`. true: it covers the nearest positioned parent, which
 *                must have a size of its own.
 *   ratio?       the box's shape as CSS aspect-ratio. Default: the clip's own
 *                shape. The box grows if `children` need more room.
 *   sizes?       how wide the still image is drawn, as for <img sizes>.
 *                Default "100vw".
 *   scrim?       a dark gradient over the footage so text can sit on it:
 *                "none" (default), "bottom", "top", "left" or "full". The
 *                gradients are solid for their first third and text must stay
 *                inside that third (a heading and a line, not a paragraph).
 *   parallax?    pixels of scroll drift for the footage (see Parallax). Default 0.
 *   decorative?  true (default) hides it from screen readers. false gives the
 *                still image the clip's alt text from the media list.
 *   credit?      show a small "Video: name (licence)" caption, in the corner
 *                diagonally opposite the pause button.
 *   priority?    load the still image straight away (only at the very top of a page).
 *   controlPosition?  corner for the pause button: "bottom-right" (default),
 *                "bottom-left", "top-right" or "top-left". Keep content out of it.
 *   children?    content drawn on top of the footage and scrim. Its wrapper
 *                is as tall as the box, so `contentClassName="flex items-end
 *                p-6"` puts text at the bottom, on a "bottom" scrim.
 *   className?          for the box.
 *   contentClassName?   for the wrapper around `children`.
 *
 * What it does for the visitor:
 * - The still image (the poster, through next/image) is all that loads with
 *   the page. No video bytes are fetched until the clip is on screen.
 * - It plays only while it is on screen and the tab is in front, and pauses
 *   the moment it is not.
 * - 4K only where it can be seen: a window at least 1920 CSS pixels wide (or
 *   3000 device pixels) and no sign of a slow or metered connection.
 *   Everyone else gets the 1080p file.
 * - A labelled pause / play button, 44 pixels or more, reachable by keyboard.
 *   The choice is remembered for the rest of the visit and applies to every
 *   background video on the site.
 * - Reduced motion or data saver: the still image only. No video, no button.
 * - If the browser refuses to autoplay (low power mode, say), the still image
 *   stays and the button offers "Play".
 */
import Image from "next/image";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { VideoClip } from "@/data/media";
import { capClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { isConstrainedConnection, readConnection, useRichMediaAllowed, useTabVisible } from "./environment";
import { creditLine, pickVideoQuality, scrimClass, videoSources, type Scrim } from "./media-source";
import { Parallax } from "./parallax";

// --- The visitor's pause choice, shared by every BackgroundVideo ------------

const STORAGE_KEY = "pokecap:background-video";
let pausedByVisitor: boolean | null = null;
const listeners = new Set<() => void>();

function readPaused(): boolean {
  if (pausedByVisitor === null) {
    try {
      pausedByVisitor = window.sessionStorage.getItem(STORAGE_KEY) === "paused";
    } catch {
      // Storage can be blocked (private mode, strict settings). The choice then lasts until the page is left.
      pausedByVisitor = false;
    }
  }
  return pausedByVisitor;
}

function writePaused(paused: boolean) {
  pausedByVisitor = paused;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, paused ? "paused" : "playing");
  } catch {
    // See readPaused.
  }
  listeners.forEach((listener) => listener());
}

function subscribeToPaused(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// --- The component -----------------------------------------------------------

const corners = {
  "bottom-right": "right-3 bottom-3",
  "bottom-left": "bottom-3 left-3",
  "top-right": "top-3 right-3",
  "top-left": "top-3 left-3",
} as const;

export interface BackgroundVideoProps {
  clip: VideoClip;
  fill?: boolean;
  ratio?: string;
  sizes?: string;
  scrim?: Scrim;
  parallax?: number;
  decorative?: boolean;
  credit?: boolean;
  priority?: boolean;
  controlPosition?: keyof typeof corners;
  children?: ReactNode;
  className?: string;
  contentClassName?: string;
}

export function BackgroundVideo({
  clip,
  fill = false,
  ratio,
  sizes = "100vw",
  scrim = "none",
  parallax = 0,
  decorative = true,
  credit = false,
  priority = false,
  controlPosition = "bottom-right",
  children,
  className,
  contentClassName,
}: BackgroundVideoProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const allowed = useRichMediaAllowed();
  const tabVisible = useTabVisible();
  const visitorPaused = useSyncExternalStore(subscribeToPaused, readPaused, () => false);

  const [onScreen, setOnScreen] = useState(false);
  /** Chosen the first time the clip comes on screen; until then there is no <video> at all. */
  const [quality, setQuality] = useState<"hd" | "uhd" | null>(null);
  /** The first frame has arrived, so the video can be shown over the still image. */
  const [hasFrame, setHasFrame] = useState(false);
  /** The browser would not autoplay. The visitor can still press Play. */
  const [blocked, setBlocked] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!allowed || !root || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        const visible = entry.isIntersecting && entry.intersectionRatio >= 0.1;
        setOnScreen(visible);
        if (visible) {
          setQuality((current) => {
            if (current) return current;
            const connection = readConnection();
            return pickVideoQuality({
              viewportWidth: window.innerWidth,
              devicePixelRatio: window.devicePixelRatio || 1,
              saveData: isConstrainedConnection(connection),
              effectiveType: connection?.effectiveType,
            });
          });
        }
      },
      { threshold: [0, 0.1] },
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, [allowed]);

  const showVideo = allowed && quality !== null && !failed;
  const shouldPlay = showVideo && onScreen && tabVisible && !visitorPaused;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!shouldPlay) {
      video.pause();
      return;
    }
    // play() is refused when the browser will not autoplay (low power mode,
    // strict settings). That is fine: the still image stays, and the button offers Play.
    video.play().catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "NotAllowedError") setBlocked(true);
    });
  }, [shouldPlay]);

  const isPlaying = !visitorPaused && !blocked;

  function toggle() {
    if (isPlaying) {
      writePaused(true);
      return;
    }
    setBlocked(false);
    writePaused(false);
    // Called straight from the click, so the browser treats it as the visitor's own action.
    videoRef.current?.play().catch(() => setBlocked(true));
  }

  const media = (
    <>
      <Image
        src={clip.poster}
        alt={decorative ? "" : clip.alt}
        fill
        sizes={sizes}
        preload={priority}
        fetchPriority={priority ? "high" : undefined}
        className="object-cover"
      />
      {showVideo ? (
        <video
          ref={videoRef}
          // The still image above carries the alt text; the video itself is never announced.
          aria-hidden="true"
          tabIndex={-1}
          muted
          playsInline
          loop
          preload="none"
          disablePictureInPicture
          disableRemotePlayback
          onLoadedData={() => setHasFrame(true)}
          onError={() => setFailed(true)}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
            hasFrame ? "opacity-100" : "opacity-0",
          )}
        >
          {videoSources(clip, quality).map((item, index, all) => (
            <source
              key={item.src}
              src={item.src}
              type={item.type}
              // Only the last <source> reports a failure for the whole list.
              onError={index === all.length - 1 ? () => setFailed(true) : undefined}
            />
          ))}
        </video>
      ) : null}
    </>
  );

  return (
    <div
      ref={rootRef}
      // A one-cell grid, so the content wrapper stretches to the full height of the box.
      className={cn(fill ? "absolute inset-0" : "relative w-full", "isolate grid overflow-clip", className)}
      style={fill ? undefined : { aspectRatio: ratio ?? `${clip.width} / ${clip.height}` }}
    >
      {parallax !== 0 ? (
        <Parallax cover shift={parallax}>
          {media}
        </Parallax>
      ) : (
        <div className="absolute inset-0">{media}</div>
      )}

      {scrim !== "none" ? (
        <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", scrimClass[scrim])} />
      ) : null}

      {children ? <div className={cn("relative", contentClassName)}>{children}</div> : null}

      {credit ? (
        <p
          className={cn(
            "absolute max-w-[calc(100%-5rem)] rounded-full bg-paper/90 px-2.5 py-0.5 text-xs font-semibold text-ink",
            // The corner diagonally opposite the pause button: clear of the button, and
            // clear of text, which sits along the button's edge (the scrim's dark end).
            controlPosition.endsWith("right") ? "left-3" : "right-3",
            controlPosition.startsWith("bottom") ? "top-3" : "bottom-3",
          )}
        >
          {creditLine(clip.credit, "Video")}
        </p>
      ) : null}

      {showVideo ? (
        <button
          type="button"
          onClick={toggle}
          aria-label={isPlaying ? "Pause background video" : "Play background video"}
          className={capClass({ tone: "paper", size: "sm", iconOnly: true }, cn("absolute", corners[controlPosition]))}
        >
          {isPlaying ? (
            <PauseIcon size={20} weight="fill" aria-hidden="true" />
          ) : (
            <PlayIcon size={20} weight="fill" aria-hidden="true" />
          )}
        </button>
      ) : null}
    </div>
  );
}
