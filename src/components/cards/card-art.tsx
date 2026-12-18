import Image from "next/image";
import type { CSSProperties } from "react";
import type { CardArtData, CardElement } from "@/lib/cards/types";
import { cn } from "@/lib/utils";

/**
 * One `sizes` value for every place a card photo is drawn (hero fan, selling
 * stage, "We pay by" band, Instagram panel, showcase, graded case, card art).
 * Cards are drawn between about 13 and 17rem wide on desktop and about a
 * third of the screen on a phone. Giving them all the same value makes the
 * browser ask for the same file each time, so each card photo is downloaded
 * once, not once per place. 15rem on desktop is 480 pixels on a 2x screen,
 * which is why 480 is in next.config.ts.
 */
export const CARD_IMAGE_SIZES = "(min-width: 1024px) 15rem, 33vw";

/**
 * Generated decorative card artwork.
 * It is original, abstract art (a colour field and a nature glyph per
 * element); it deliberately does not imitate any real card design.
 * Everything scales with the card's width through container query units.
 */

/*
 * Each element's colours come from the site palette (Pistachio, Frost and
 * Iced Denim, with deep denim and a dark olive for depth), told apart by tone
 * and by the glyph: the Pistachio family for fire, lightning, grass and
 * fighting; the denim family for water, psychic and darkness; Frost greys for
 * metal and colourless; dragon runs from denim to Pistachio.
 */
const palettes: Record<CardElement, { from: string; to: string; glyph: string }> = {
  fire: { from: "#e3e98f", to: "#9ea63a", glyph: "#f7f9e2" },
  water: { from: "#c5def8", to: "#5798d7", glyph: "#f1f8ff" },
  grass: { from: "#dceec8", to: "#7f9a3c", glyph: "#f3f9e8" },
  lightning: { from: "#f4f6cf", to: "#cfd56e", glyph: "#fdfef2" },
  psychic: { from: "#dde3f7", to: "#7f8fd0", glyph: "#f4f6ff" },
  fighting: { from: "#e8e8bc", to: "#8a8a45", glyph: "#f7f6e4" },
  darkness: { from: "#7d9ab8", to: "#0b3a62", glyph: "#e6f1fa" },
  metal: { from: "#e6f1fa", to: "#9fb4c8", glyph: "#ffffff" },
  dragon: { from: "#c5def8", to: "#b9c255", glyph: "#f8fcff" },
  colorless: { from: "#f8fcff", to: "#d4dde6", glyph: "#ffffff" },
};

const glyphs: Record<CardElement, string> = {
  fire: "M50 6c11 20 30 31 28 56-2 20-15 32-28 32S24 82 22 62c-1-15 9-21 14-33 5 10 8 14 12 17-2-14-2-27 2-40z",
  water: "M50 6c16 24 30 41 30 58a30 30 0 0 1-60 0c0-17 14-34 30-58z",
  grass: "M16 84c0-42 26-70 70-70 0 44-28 70-70 70zm0 0 44-44",
  lightning: "M58 5 20 55h25l-8 40 43-54H55z",
  psychic: "M50 4c4 29 17 42 46 46-29 4-42 17-46 46-4-29-17-42-46-46 29-4 42-17 46-46z",
  fighting: "m50 4 11 25 26-9-9 26 25 11-25 11 9 26-26-9-11 25-11-25-26 9 9-26L-3 57l25-11-9-26 26 9z",
  darkness: "M63 8a43 43 0 1 0 29 54A33 33 0 1 1 63 8z",
  metal: "M50 5 89 27v46L50 95 11 73V27zm0 27a18 18 0 1 0 0 36 18 18 0 0 0 0-36z",
  dragon: "M12 30 50 8l38 22-38 14zm0 24 38 14 38-14v14L50 82 12 68zm0-12 38 14 38-14",
  colorless: "m50 5 13 29 32 4-24 22 7 31-28-16-28 16 7-31L5 38l32-4z",
};

function Glyph({ element, className }: { element: CardElement; className?: string }) {
  return (
    <svg viewBox="-6 -6 112 112" aria-hidden="true" className={className} focusable="false">
      <path
        d={glyphs[element]}
        fill="var(--art-glyph)"
        fillRule="evenodd"
        stroke="var(--color-ink)"
        strokeWidth="5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

type ArtProduct = CardArtData;

interface CardArtProps {
  product: ArtProduct;
  className?: string;
}

function artStyle(element: CardElement): CSSProperties {
  const palette = palettes[element];
  return {
    "--art-from": palette.from,
    "--art-to": palette.to,
    "--art-glyph": palette.glyph,
    containerType: "inline-size",
  } as CSSProperties;
}

const field =
  "bg-[radial-gradient(circle_at_30%_22%,rgb(255_255_255/0.55)_0,transparent_42%),linear-gradient(150deg,var(--art-from),var(--art-to))]";

function CardFace({ product, compact = false }: { product: ArtProduct; compact?: boolean }) {
  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col overflow-hidden rounded-[inherit] border-[3cqw] border-paper",
        field,
      )}
    >
      <div className="absolute inset-0 bg-[repeating-radial-gradient(circle_at_50%_38%,transparent_0_5.5cqw,rgb(255_255_255/0.16)_5.5cqw_6.2cqw)]" />
      <div className="relative flex flex-1 items-center justify-center px-[14cqw] pt-[6cqw]">
        <Glyph
          element={product.element}
          className="w-full max-w-[58cqw] drop-shadow-[0.9cqw_1.2cqw_0_rgb(4_40_71/0.35)]"
        />
      </div>
      {compact ? null : (
        <div className="relative m-[3.5cqw] rounded-[3cqw] border-[0.7cqw] border-current bg-paper/95 px-[4cqw] py-[3cqw] text-ink">
          <p className="line-clamp-2 font-display text-[7.4cqw] leading-[1.05] font-semibold">{product.name}</p>
          {product.setName || product.cardNumber ? (
            <p className="mt-[1cqw] truncate text-[4.3cqw] leading-tight font-semibold opacity-80">
              {[product.setName, product.cardNumber ? `#${product.cardNumber}` : null].filter(Boolean).join(" ")}
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}

function SealedFace({ product }: { product: ArtProduct }) {
  return (
    <div className={cn("crimp-top relative flex h-full w-full flex-col overflow-hidden [--crimp:3.2cqw]", field)}>
      <div className="absolute inset-0 bg-[repeating-linear-gradient(100deg,transparent_0_7cqw,rgb(255_255_255/0.2)_7cqw_8.4cqw)]" />
      <div className="relative flex flex-1 items-center justify-center px-[18cqw]">
        <Glyph element={product.element} className="w-full drop-shadow-[0.9cqw_1.2cqw_0_rgb(4_40_71/0.35)]" />
      </div>
      <div className="relative bg-ink px-[5cqw] py-[4cqw] text-center text-paper">
        <p className="line-clamp-3 font-display text-[6.6cqw] leading-[1.08] font-semibold">{product.name}</p>
      </div>
      <div className="h-[5cqw] bg-[repeating-linear-gradient(90deg,rgb(4_40_71/0.28)_0_1.1cqw,transparent_1.1cqw_2.2cqw)]" />
    </div>
  );
}

function SlabFace({ product }: { product: ArtProduct }) {
  return (
    <div className="flex h-full w-full flex-col gap-[2.5cqw] rounded-[5cqw] border-[0.9cqw] border-pine/60 bg-foam/80 p-[3.5cqw] backdrop-blur-[2px]">
      <div className="flex items-center justify-between gap-[2cqw] rounded-[2.5cqw] border-[0.7cqw] border-ink bg-paper px-[4cqw] py-[2.2cqw] text-ink">
        <div className="min-w-0">
          <p className="truncate text-[4.6cqw] leading-tight font-bold">{product.name}</p>
          <p className="truncate text-[3.6cqw] leading-tight opacity-80">
            {[product.setName, product.cardNumber ? `#${product.cardNumber}` : null].filter(Boolean).join(" ")}
          </p>
        </div>
        <p className="shrink-0 text-right font-display text-[4cqw] leading-none font-semibold">
          {product.gradingCompany}
          <span className="block text-[10cqw] leading-[0.95] font-bold">{product.grade ?? "?"}</span>
        </p>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-[3.5cqw] border-[0.6cqw] border-ink/70">
        <CardFace product={product} compact />
      </div>
    </div>
  );
}

function SupplyFace({ product }: { product: ArtProduct }) {
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[inherit] border-[3cqw] border-paper bg-cream">
      <div className="relative flex flex-1 items-center justify-center">
        {[0, 1, 2].map((layer) => (
          <div
            key={layer}
            className="absolute aspect-[63/88] w-[46cqw] rounded-[3cqw] border-[0.8cqw] border-ink bg-[linear-gradient(150deg,var(--art-from),var(--art-to))]"
            style={{
              transform: `translate(${(layer - 1) * 7}cqw, ${(1 - layer) * 4}cqw) rotate(${(layer - 1) * 7}deg)`,
              opacity: 0.55 + layer * 0.2,
            }}
          />
        ))}
      </div>
      <div className="px-[5cqw] pb-[5cqw] text-center text-ink">
        <p className="line-clamp-2 font-display text-[6.8cqw] leading-[1.08] font-semibold">{product.name}</p>
      </div>
    </div>
  );
}

/** Decorative artwork, hidden from screen readers. Put any name that matters in real text nearby. */
export function CardArt({ product, className }: CardArtProps) {
  // A single card with a real photo shows the photo; everything else is drawn.
  if (product.photo && product.category === "singles") {
    return (
      <div
        className={cn("tcg-card relative overflow-hidden select-none", className)}
        aria-hidden="true"
        data-category="singles"
      >
        <Image src={product.photo} alt="" fill sizes={CARD_IMAGE_SIZES} className="object-cover" />
      </div>
    );
  }
  return (
    <div
      className={cn("tcg-card bg-paper select-none", className)}
      style={artStyle(product.element)}
      aria-hidden="true"
      data-category={product.category}
    >
      {product.category === "sealed" ? (
        <SealedFace product={product} />
      ) : product.category === "graded" ? (
        <SlabFace product={product} />
      ) : product.category === "accessories" ? (
        <SupplyFace product={product} />
      ) : (
        <CardFace product={product} />
      )}
    </div>
  );
}
