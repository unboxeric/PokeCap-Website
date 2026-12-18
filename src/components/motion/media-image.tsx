/*
 * MediaImage: a photo from the media list (src/data/media.ts), shown through
 * next/image so every screen gets a file of the right size, up to 4K.
 *
 * For Server Components. It has no state, but to look a photo up by its id
 * it brings the whole media list with it (media-lookup.ts), which must never
 * end up in a Client Component's code.
 *
 * Props:
 *   photo        the entry from the media list, or just its id ("beach-01").
 *   sizes        REQUIRED. How wide the photo is drawn, as for <img sizes>, for
 *                example "100vw" or "(min-width: 1024px) 50vw, 100vw". This is
 *                what stops a phone downloading the 4K file.
 *   fill?        false (default): the photo keeps its own shape and is as wide
 *                as its container. true: it covers a box, cropped to fit. The
 *                box is this component when `ratio` is given, otherwise the
 *                nearest positioned parent (which must have a size of its own).
 *   ratio?       with `fill`: the box's shape as CSS aspect-ratio, "16 / 9".
 *   decorative?  true hides the photo from screen readers (alt=""). Use it
 *                when the photo is only atmosphere. Default false: the alt
 *                text from the media list is used.
 *   alt?         replaces the alt text from the media list.
 *   credit?      show a small "Photo: name (licence)" caption. Below the photo
 *                normally, in the bottom corner with `fill`.
 *   priority?    load it straight away and preload it. Only for the one photo
 *                at the very top of a page. Default false (lazy).
 *   position?    with `fill`: which part to keep when cropping, as CSS
 *                object-position ("50% 30%"). Default centre.
 *   className?        for the wrapper.
 *   imageClassName?   for the <img> itself (for example rounded corners).
 *
 * While the file loads, the photo's blurred preview (or its average colour)
 * holds the space, so nothing on the page jumps.
 */
import Image from "next/image";
import type { Photo } from "@/data/media";
import { cn } from "@/lib/utils";
import { resolvePhoto } from "./media-lookup";
import { creditLine } from "./media-source";

export interface MediaImageProps {
  photo: Photo | string;
  sizes: string;
  fill?: boolean;
  ratio?: string;
  decorative?: boolean;
  alt?: string;
  credit?: boolean;
  priority?: boolean;
  position?: string;
  className?: string;
  imageClassName?: string;
}

export function MediaImage({
  photo: source,
  sizes,
  fill = false,
  ratio,
  decorative = false,
  alt,
  credit = false,
  priority = false,
  position,
  className,
  imageClassName,
}: MediaImageProps) {
  const photo = resolvePhoto(source);
  const altText = decorative ? "" : (alt ?? photo.alt);
  const hasBlur = photo.blurDataURL.startsWith("data:image/");
  const shared = {
    src: photo.src,
    sizes,
    placeholder: hasBlur ? ("blur" as const) : ("empty" as const),
    blurDataURL: hasBlur ? photo.blurDataURL : undefined,
    // Next.js 16: `preload` replaces the old `priority` prop.
    preload: priority,
    fetchPriority: priority ? ("high" as const) : undefined,
  };
  const caption = credit ? creditLine(photo.credit) : null;

  if (fill) {
    return (
      <div
        className={cn(ratio ? "relative w-full" : "absolute inset-0", "overflow-clip", className)}
        style={{ aspectRatio: ratio, backgroundColor: photo.colour }}
      >
        <Image
          {...shared}
          alt={altText}
          fill
          className={cn("object-cover", imageClassName)}
          style={position ? { objectPosition: position } : undefined}
        />
        {caption ? (
          <p className="absolute right-2 bottom-2 max-w-[calc(100%-1rem)] rounded-full bg-paper/90 px-2.5 py-0.5 text-xs font-semibold text-ink">
            {caption}
          </p>
        ) : null}
      </div>
    );
  }

  const image = (
    <Image
      {...shared}
      alt={altText}
      width={photo.width}
      height={photo.height}
      className={cn("h-auto w-full", imageClassName)}
      style={{ backgroundColor: photo.colour }}
    />
  );

  if (!caption) {
    return <div className={className}>{image}</div>;
  }
  return (
    <figure className={className}>
      {image}
      <figcaption className="mt-1.5 text-sm text-ink-soft">{caption}</figcaption>
    </figure>
  );
}
