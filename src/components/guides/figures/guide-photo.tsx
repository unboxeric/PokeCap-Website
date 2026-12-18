import type { ReactNode } from "react";
import { MediaImage } from "@/components/motion/media-image";
import { pagePhotos, photo as findPhoto } from "@/data/media";
import { cn } from "@/lib/utils";

/*
 * How wide the photo is drawn, as for <img sizes>, so the browser downloads a
 * file big enough to look sharp and no bigger.
 */

/** In a reading column with "On this page" beside it, as on each guide and /faq: about 48rem on a laptop. */
const COLUMN_PHOTO_SIZES = "(min-width: 64rem) 48rem, 100vw";

/**
 * Across the whole page, as on /sell, /schedule, /contact and /guides. The page
 * (.shell in globals.css) is at most 76rem wide with up to 2.5rem of padding
 * on each side, so the photo is at most 71rem, or about 92% of a narrower screen.
 */
export const FULL_WIDTH_PHOTO_SIZES = "(min-width: 76rem) 71rem, 92vw";

/**
 * A wide scenery photo (src/data/media.ts) for a guide or the FAQ. The photo
 * is atmosphere, so it is hidden from screen readers. The owner asked for no
 * text under these photos; their credits are on /credits. An optional caption
 * stays possible, and must never call the photo PokeCap's own place or stock.
 *
 * Without a caption the photo sits in a plain <div>, not a <figure>: a figure
 * holding only a hidden photo would reach screen readers as an empty "figure"
 * with no name.
 *
 *   <GuidePhoto photo="forest-waterfall" />
 */
interface GuidePhotoProps {
  /** An id from src/data/media.ts. */
  photo: string;
  /** Plain words under the photo. Usually left out. */
  caption?: ReactNode;
  /** The shape of the crop, as CSS aspect-ratio. Default a wide strip. */
  ratio?: string;
  position?: string;
  /**
   * How wide the photo is drawn. The default fits a reading column; pass
   * FULL_WIDTH_PHOTO_SIZES when the photo spans the whole page.
   */
  sizes?: string;
  /**
   * Load the photo straight away, ahead of other pictures. Only for a photo
   * that is the biggest thing on a page's first screen: the one near the top
   * of /sell, /schedule and /contact. Every other photo loads lazily, when the
   * reader scrolls near it.
   */
  priority?: boolean;
  className?: string;
}

export function GuidePhoto({
  photo,
  caption,
  ratio = "21 / 9",
  position,
  sizes = COLUMN_PHOTO_SIZES,
  priority = false,
  className,
}: GuidePhotoProps) {
  // A figure only when there are words to go with the photo (see above).
  const Wrapper = caption ? "figure" : "div";
  return (
    <Wrapper className={cn("mt-2 flex flex-col gap-2", className)}>
      <MediaImage
        photo={photo}
        fill
        ratio={ratio}
        decorative
        position={position}
        sizes={sizes}
        priority={priority}
        className="sticker sticker-flat overflow-hidden"
      />
      {caption ? <figcaption className="text-[0.95rem] text-ink-soft">{caption}</figcaption> : null}
    </Wrapper>
  );
}

/** Everything GuidePhoto takes except the photo (the page picks it) and a caption (never text under these). */
interface PagePhotoProps extends Omit<GuidePhotoProps, "photo" | "caption"> {
  /** A key of pagePhotos: a page ("sell") or a guide slug. */
  page: string;
}

/**
 * The one scenery photo a page shows, chosen in pagePhotos (src/data/media.ts),
 * with no text under it.
 *
 *   <PagePhoto page="faq" />
 *   <PagePhoto page="sell" priority sizes={FULL_WIDTH_PHOTO_SIZES} />   near the top, across the page
 */
export function PagePhoto({ page, ...photoProps }: PagePhotoProps) {
  const id = pagePhotos[page];
  const picture = findPhoto(id);
  return <GuidePhoto photo={picture.id} {...photoProps} />;
}
