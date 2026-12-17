/*
 * PhotoBand: a full-width strip of the page with a photo or a video behind it
 * and a solid panel of content on top. Use it to break up a long page with
 * some scenery.
 *
 * Works in Server Components (it has no state of its own).
 *
 * Props:
 *   photo?  or  video?   exactly one: an entry from the media list
 *                (src/data/media.ts) or its id.
 *   children     what goes in the panel: a heading, a sentence or two, a button.
 *   height?      "sm" | "md" (default) | "lg": how tall the band is at least.
 *                It grows if the panel needs more room, so text is never cut off.
 *   align?       "left" (default) | "center" | "right": where the panel sits.
 *   panel?       "paper" (default): a solid sticker panel with ink text.
 *                "none": no panel; `children` sit straight on the scrim, so
 *                they must use light text (text-paper / text-white) and stay
 *                on the dark end of it.
 *   scrim?       gradient over the media: "none" | "bottom" | "top" | "left" |
 *                "full". Default: "none" with a panel, "full" without one.
 *   parallax?    pixels of scroll drift for the media. Default 36. 0 turns it off.
 *   decorative?  true (default): the media is atmosphere and hidden from
 *                screen readers. false: its alt text from the media list is read.
 *   credit?      show a small credit caption in a corner. Default false.
 *   priority?    load the still image straight away (only for a band at the
 *                very top of a page).
 *   position?    photos only: which part to keep when cropping, as CSS
 *                object-position. Default centre.
 *   as?          "section" (default) or "div".
 *   labelledBy?  id of the heading inside `children`; names the section for
 *                screen readers (aria-labelledby). Recommended with "section".
 *   className?        for the band.
 *   panelClassName?   for the panel.
 *
 * Why a solid panel: text over moving footage or a busy photo only stays
 * readable if something solid is behind it. The panel is the paper sticker,
 * never Liquid Glass (glass over a photo cannot promise 4.5:1).
 */
import type { ReactNode } from "react";
import type { Photo, VideoClip } from "@/data/media";
import { cn } from "@/lib/utils";
import { BackgroundVideo } from "./background-video";
import { MediaImage } from "./media-image";
import { resolvePhoto, resolveVideo } from "./media-lookup";
import { creditLine, scrimClass, type Scrim } from "./media-source";
import { Parallax } from "./parallax";

const heights = {
  sm: "min-h-[clamp(16rem,38svh,24rem)]",
  md: "min-h-[clamp(20rem,56svh,36rem)]",
  lg: "min-h-[clamp(24rem,78svh,52rem)]",
} as const;

const alignments = {
  left: "justify-start",
  center: "justify-center text-center",
  right: "justify-end",
} as const;

interface PhotoBandBase {
  children: ReactNode;
  height?: keyof typeof heights;
  align?: keyof typeof alignments;
  panel?: "paper" | "none";
  scrim?: Scrim;
  parallax?: number;
  decorative?: boolean;
  credit?: boolean;
  priority?: boolean;
  position?: string;
  as?: "section" | "div";
  labelledBy?: string;
  className?: string;
  panelClassName?: string;
}

export type PhotoBandProps = PhotoBandBase &
  ({ photo: Photo | string; video?: undefined } | { video: VideoClip | string; photo?: undefined });

export function PhotoBand({
  photo,
  video,
  children,
  height = "md",
  align = "left",
  panel = "paper",
  scrim,
  parallax = 36,
  decorative = true,
  credit = false,
  priority = false,
  position,
  as: Tag = "section",
  labelledBy,
  className,
  panelClassName,
}: PhotoBandProps) {
  const shade: Scrim = scrim ?? (panel === "none" ? "full" : "none");

  return (
    <Tag
      aria-labelledby={labelledBy}
      // overflow-clip, not overflow-hidden: `hidden` would break position: sticky further down the page.
      className={cn("relative isolate flex w-full items-end overflow-clip", heights[height], className)}
    >
      {video !== undefined ? (
        <BackgroundVideo
          // Looked up here, on the server, so the media list never travels to the browser with the video player.
          clip={resolveVideo(video)}
          fill
          parallax={parallax}
          scrim={shade}
          decorative={decorative}
          credit={credit}
          priority={priority}
          // Away from the panel, which sits at the bottom.
          controlPosition={align === "right" ? "top-left" : "top-right"}
        />
      ) : (
        <div className="absolute inset-0">
          {parallax !== 0 ? (
            <Parallax cover shift={parallax}>
              <MediaImage
                photo={photo}
                fill
                sizes="100vw"
                decorative={decorative}
                priority={priority}
                position={position}
              />
            </Parallax>
          ) : (
            <MediaImage
              photo={photo}
              fill
              sizes="100vw"
              decorative={decorative}
              priority={priority}
              position={position}
            />
          )}
          {shade !== "none" ? (
            <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", scrimClass[shade])} />
          ) : null}
        </div>
      )}

      {/*
        The content sits above the media. Its empty space lets clicks through
        (pointer-events-none) so the video's pause button underneath stays
        usable; the panel itself takes clicks as normal. A video band keeps
        extra room at the top so the panel can never cover that button.
      */}
      <div
        className={cn(
          "shell pointer-events-none relative flex pb-8 sm:pb-12",
          video !== undefined ? "pt-18" : "pt-8 sm:pt-12",
          alignments[align],
        )}
      >
        {panel === "paper" ? (
          <div className={cn("sticker pointer-events-auto w-full max-w-xl p-6 text-ink sm:p-8", panelClassName)}>
            {children}
          </div>
        ) : (
          <div className={cn("pointer-events-auto w-full max-w-2xl", panelClassName)}>{children}</div>
        )}
      </div>

      {credit && video === undefined ? (
        // The photo's own caption would move with the parallax layer, so the band draws it instead.
        <PhotoCredit photo={photo} align={align} />
      ) : null}
    </Tag>
  );
}

function PhotoCredit({ photo, align }: { photo: Photo | string; align: keyof typeof alignments }) {
  return (
    <p
      className={cn(
        "absolute top-3 max-w-[calc(100%-1.5rem)] rounded-full bg-paper/90 px-2.5 py-0.5 text-xs font-semibold text-ink",
        align === "right" ? "left-3" : "right-3",
      )}
    >
      {creditLine(resolvePhoto(photo).credit)}
    </p>
  );
}
