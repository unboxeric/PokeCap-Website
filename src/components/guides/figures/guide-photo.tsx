import type { ReactNode } from "react";
import { MediaImage } from "@/components/motion/media-image";
import { cn } from "@/lib/utils";

/**
 * A wide scenery photo (src/data/media.ts) for a guide or the FAQ, with a
 * caption. The photo is atmosphere, so it is hidden from screen readers, and
 * the caption must not call it PokeCap's own place or stock.
 *
 *   <GuidePhoto photo="forest-waterfall" caption="..." />
 */
interface GuidePhotoProps {
  /** An id from src/data/media.ts. */
  photo: string;
  /** Plain words under the photo. */
  caption: ReactNode;
  /** The shape of the crop, as CSS aspect-ratio. Default a wide strip. */
  ratio?: string;
  position?: string;
  className?: string;
}

export function GuidePhoto({ photo, caption, ratio = "21 / 9", position, className }: GuidePhotoProps) {
  return (
    <figure className={cn("mt-2 flex flex-col gap-2", className)}>
      <MediaImage
        photo={photo}
        fill
        ratio={ratio}
        decorative
        credit
        position={position}
        sizes="(min-width: 64rem) 48rem, 100vw"
        className="sticker sticker-flat overflow-hidden"
      />
      <figcaption className="text-[0.95rem] text-ink-soft">{caption}</figcaption>
    </figure>
  );
}
