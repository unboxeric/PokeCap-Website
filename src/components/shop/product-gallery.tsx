"use client";

import Image from "next/image";
import { useState } from "react";
import { HoloCard } from "@/components/cards/holo-card";
import { ProductVisual } from "@/components/cards/product-visual";
import type { Product } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

type GalleryProduct = Pick<
  Product,
  "name" | "category" | "element" | "setName" | "cardNumber" | "gradingCompany" | "grade" | "imageUrls"
>;

const MAIN_SIZES = "(min-width: 1024px) 24rem, (min-width: 640px) 22rem, 78vw";

/**
 * The big picture on a product page. Listings without photos show the
 * generated card art; listings with several photos get a row of thumbnails
 * to switch between them. Cards and slabs sit under the holographic foil.
 */
export function ProductGallery({ product }: { product: GalleryProduct }) {
  const photos = product.imageUrls;
  const [selected, setSelected] = useState(0);
  const index = Math.min(selected, Math.max(0, photos.length - 1));
  const foil = product.category === "singles" || product.category === "graded";

  // ProductVisual shows the first photo it is given, so hand it the chosen one.
  const visual = (
    <ProductVisual
      product={photos.length > 0 ? { ...product, imageUrls: [photos[index]!] } : product}
      sizes={MAIN_SIZES}
      priority
    />
  );

  return (
    <div>
      <div className="sleeve mx-auto max-w-[26rem] rounded-[1.75rem] border-2 border-pine/25 bg-white/55 p-5 sm:p-7">
        {foil ? (
          <HoloCard tilt={0.8} idle>
            {visual}
          </HoloCard>
        ) : (
          visual
        )}
      </div>

      {photos.length > 1 ? (
        <>
          <ul
            aria-label="Photos of this listing"
            className="mx-auto mt-4 flex max-w-[26rem] flex-wrap justify-center gap-3"
          >
            {photos.map((photo, photoIndex) => (
              <li key={photo}>
                <button
                  type="button"
                  aria-label={`Show photo ${photoIndex + 1} of ${photos.length}`}
                  aria-current={photoIndex === index ? "true" : undefined}
                  onClick={() => setSelected(photoIndex)}
                  className={cn(
                    "relative block aspect-[63/88] w-14 overflow-hidden rounded-lg border-[length:var(--outline-width)] bg-paper transition-transform sm:w-16",
                    photoIndex === index
                      ? "border-pine shadow-[var(--shadow-sticker-sm)]"
                      : "border-pine/35 hover:-translate-y-0.5 hover:border-pine",
                  )}
                >
                  <Image src={photo} alt="" fill sizes="4rem" className="object-cover" />
                </button>
              </li>
            ))}
          </ul>
          <p role="status" className="visually-hidden">
            Showing photo {index + 1} of {photos.length}
          </p>
        </>
      ) : null}
    </div>
  );
}
