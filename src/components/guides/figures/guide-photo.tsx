import type { ReactNode } from "react";
import { MediaImage } from "@/components/motion/media-image";
import { pagePhotos, photo as findPhoto } from "@/data/media";
import { cn } from "@/lib/utils";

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
  className?: string;
}

export function GuidePhoto({ photo, caption, ratio = "21 / 9", position, className }: GuidePhotoProps) {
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
        sizes="(min-width: 64rem) 48rem, 100vw"
        className="sticker sticker-flat overflow-hidden"
      />
      {caption ? <figcaption className="text-[0.95rem] text-ink-soft">{caption}</figcaption> : null}
    </Wrapper>
  );
}

/**
 * The one scenery photo a page shows, chosen in pagePhotos (src/data/media.ts),
 * with no text under it.
 *
 *   <PagePhoto page="sell" />
 */
export function PagePhoto({
  page,
  ratio,
  position,
  className,
}: {
  /** A key of pagePhotos: a page ("sell") or a guide slug. */
  page: string;
  ratio?: string;
  position?: string;
  className?: string;
}) {
  const id = pagePhotos[page];
  const picture = findPhoto(id);
  return (
    <GuidePhoto
      photo={picture.id}
      ratio={ratio}
      position={position}
      className={className}
    />
  );
}
