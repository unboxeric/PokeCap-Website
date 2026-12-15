import Link from "next/link";
import { gradeDescription, gradeLabel, setLine, stockLabel, stockLevel } from "@/lib/catalog/describe";
import type { Product } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import { Chip } from "@/components/ui/chip";
import { Price } from "@/components/ui/price";
import { HoloCard } from "./holo-card";
import { ProductVisual } from "./product-visual";

interface ProductCardProps {
  product: Product;
  /** Heading level for the product name, so grids fit any page outline. */
  headingLevel?: 2 | 3 | 4;
  priority?: boolean;
  className?: string;
}

/**
 * A listing tile: the card sits in a binder pocket, with its name, set,
 * condition and price underneath. The whole tile is one link.
 */
export function ProductCard({ product, headingLevel = 3, priority, className }: ProductCardProps) {
  const Heading = `h${headingLevel}` as const;
  const set = setLine(product);
  const grade = gradeLabel(product);
  const level = stockLevel(product.available);
  const foil = product.category === "singles" || product.category === "graded";

  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="sleeve border-pine/25 rounded-[1.4rem] border-2 bg-white/55 p-3 transition-colors duration-200 group-hover:bg-white/80 sm:p-4">
        {foil ? (
          <HoloCard tilt={0.7}>
            <ProductVisual product={product} priority={priority} />
          </HoloCard>
        ) : (
          <ProductVisual product={product} priority={priority} />
        )}
        {level === "sold-out" ? (
          <Chip tone="berry" className="absolute top-5 left-5 z-10 -rotate-3">
            Sold out
          </Chip>
        ) : level === "last-one" ? (
          <Chip tone="butter" className="absolute top-5 left-5 z-10 -rotate-3">
            Last one
          </Chip>
        ) : null}
      </div>

      <div className="mt-3 flex flex-1 flex-col gap-2 px-1">
        <Heading className="display-sm">
          <Link
            href={`/shop/${product.slug}`}
            className="decoration-lagoon after:absolute after:inset-0 after:rounded-[1.4rem] hover:underline focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-ink"
          >
            {product.name}
          </Link>
        </Heading>
        {set ? <p className="text-ink-soft text-[0.95rem] leading-snug">{set}</p> : null}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          <Price amountCents={product.priceCents} currency={product.currency} compareAtCents={product.compareAtCents} />
          {grade ? (
            <Chip tone={product.gradingCompany ? "caramel" : "aqua"} title={gradeDescription(product) ?? undefined}>
              <span aria-hidden="true">{grade}</span>
              <span className="visually-hidden">{gradeDescription(product)}</span>
            </Chip>
          ) : null}
        </div>
        <p className="visually-hidden">{stockLabel(product)}</p>
      </div>
    </article>
  );
}
