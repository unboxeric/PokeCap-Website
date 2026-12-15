"use client";

/*
 * PhotoGallery: a set of photos from the media list (src/data/media.ts) as
 * tiles. Click or press Enter on one to see it large, with its description and
 * credit, in the Lightbox; arrow keys (or a swipe) step through the rest.
 *
 * Props:
 *   photos     entries from the media list, or their ids, in order.
 *   label      names the list for screen readers, for example "Photos from
 *              card shows". Required.
 *   layout?    "grid" (default): two tiles across on a phone, three on a
 *              tablet, four on a desktop.
 *              "rail": one row that scrolls sideways and snaps tile by tile.
 *              Give a rail a parent that may be wider than the text column.
 *   shape?     the tiles' shape as CSS aspect-ratio. Default "4 / 3". Photos
 *              are cropped to fit; the Lightbox shows them whole.
 *   sizes?     how wide one tile is drawn, as for <img sizes>. The defaults
 *              suit a gallery inside `.shell`; pass your own if the gallery is
 *              narrower or wider than that.
 *   className? for the list.
 *
 * Each tile is a real <button>, at least 44 pixels in both directions, named
 * "View larger: " plus the photo's alt text. Opening the Lightbox pauses page
 * scrolling and closing it puts focus back on the tile.
 */
import Image from "next/image";
import { MagnifyingGlassPlusIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import type { Photo } from "@/data/media";
import { cn } from "@/lib/utils";
import { Lightbox, type LightboxItem } from "./lightbox";
import { resolvePhoto } from "./media-source";

export interface PhotoGalleryProps {
  photos: readonly (Photo | string)[];
  label: string;
  layout?: "grid" | "rail";
  shape?: string;
  sizes?: string;
  className?: string;
}

const defaultSizes = {
  grid: "(min-width: 1024px) 18rem, (min-width: 640px) 31vw, 46vw",
  rail: "(min-width: 640px) 22rem, 78vw",
} as const;

export function PhotoGallery({ photos, label, layout = "grid", shape = "4 / 3", sizes, className }: PhotoGalleryProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const list = photos.map(resolvePhoto);

  const items: LightboxItem[] = list.map((photo) => ({
    id: photo.id,
    src: photo.src,
    width: photo.width,
    height: photo.height,
    alt: photo.alt,
    title: photo.alt,
    credit: photo.credit,
    blurDataURL: photo.blurDataURL,
  }));

  function handleIndexChange(next: number | null) {
    // Stepping in the Lightbox moves the "opener" along, so closing returns
    // focus to the tile of the photo that was last on screen.
    if (next !== null) openerRef.current = tileRefs.current[next] ?? openerRef.current;
    setOpenIndex(next);
  }

  return (
    <>
      <ul
        aria-label={label}
        // Lenis leaves sideways gestures on a rail to the browser.
        data-lenis-prevent-horizontal={layout === "rail" ? "" : undefined}
        className={cn(
          layout === "grid"
            ? "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
            : // Padding leaves room for the offset shadow and the focus ring, which the scroller would otherwise clip.
              "flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-1 pt-2 pb-5",
          className,
        )}
      >
        {list.map((photo, index) => {
          const hasBlur = photo.blurDataURL.startsWith("data:image/");
          return (
            <li key={photo.id} className={layout === "rail" ? "w-[min(78vw,22rem)] shrink-0 snap-start" : undefined}>
              <button
                ref={(element) => {
                  tileRefs.current[index] = element;
                }}
                type="button"
                aria-label={`View larger: ${photo.alt}`}
                onClick={() => handleIndexChange(index)}
                className="sticker group relative block w-full cursor-zoom-in overflow-clip p-0 motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:-translate-y-1"
                style={{ aspectRatio: shape, backgroundColor: photo.colour }}
              >
                <Image
                  src={photo.src}
                  // The button's label already describes the photo.
                  alt=""
                  fill
                  sizes={sizes ?? defaultSizes[layout]}
                  placeholder={hasBlur ? "blur" : "empty"}
                  blurDataURL={hasBlur ? photo.blurDataURL : undefined}
                  className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                />
                <span
                  aria-hidden="true"
                  className="absolute right-2 bottom-2 grid size-8 place-items-center rounded-full border-2 border-pine bg-paper text-ink"
                >
                  <MagnifyingGlassPlusIcon size={16} weight="bold" />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <Lightbox
        items={items}
        index={openIndex}
        onIndexChange={handleIndexChange}
        noun="photo"
        returnFocusTo={openerRef}
      />
    </>
  );
}
