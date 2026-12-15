import Link from "next/link";
import { CardArt } from "@/components/cards/card-art";
import { PRODUCT_CATEGORIES, categoryLabels, type CardElement, type Product, type ProductCategory } from "@/lib/catalog/types";
import { cn, plural } from "@/lib/utils";

/** What the shop holds in one category right now. */
export interface CategorySummary {
  category: ProductCategory;
  /** Number of active listings. */
  total: number;
  /** One or two of the newest listings, used for the artwork on the tile. */
  samples: Product[];
}

const tiles: Record<ProductCategory, { blurb: string; surface: string; element: CardElement }> = {
  singles: {
    blurb: "Individual cards, each listed with its condition.",
    surface: "bg-aqua",
    element: "water",
  },
  sealed: {
    blurb: "Boxes, bundles and packs that are still factory sealed.",
    surface: "bg-butter",
    element: "grass",
  },
  graded: {
    blurb: "Cards graded and sealed in a case by a grading company.",
    surface: "bg-sky",
    element: "lightning",
  },
  accessories: {
    blurb: "Sleeves, top loaders and other ways to keep cards safe.",
    surface: "bg-cream",
    element: "psychic",
  },
};

type Art = Parameters<typeof CardArt>[0]["product"];

/** Artwork for a tile: real listings when the category has some, otherwise a plain stand-in. */
function tileArt(summary: CategorySummary): Art[] {
  if (summary.samples.length > 0) return summary.samples.slice(0, 2);
  return [
    {
      name: categoryLabels[summary.category],
      category: summary.category,
      element: tiles[summary.category].element,
      setName: null,
      cardNumber: null,
      gradingCompany: null,
      grade: null,
    },
  ];
}

/** The four ways to shop, as big sticker tiles. Each tile is one link to the shop, filtered to that category. */
export function CategoryTiles({ summaries }: { summaries: CategorySummary[] }) {
  const byCategory = new Map(summaries.map((summary) => [summary.category, summary]));

  return (
    <section aria-labelledby="ways-heading" className="shell pt-16 sm:pt-24">
      <h2 id="ways-heading" className="display-lg">
        Ways to shop
      </h2>
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 sm:gap-6 lg:mt-20 lg:grid-cols-4">
        {PRODUCT_CATEGORIES.map((category) => {
          const summary = byCategory.get(category) ?? { category, total: 0, samples: [] };
          const art = tileArt(summary);
          const tile = tiles[category];
          return (
            <li
              key={category}
              className={cn(
                "sticker group relative flex items-center gap-4 p-4 transition-transform duration-200 ease-settle hover:-translate-y-1 sm:p-5 lg:flex-col lg:items-stretch lg:gap-0 lg:pt-0",
                tile.surface,
              )}
            >
              {/* The cards poke out of the top of the tile on wide screens, and sit to the side on phones. */}
              <div
                aria-hidden="true"
                className="relative order-last mr-3 w-20 shrink-0 min-[26rem]:w-24 lg:order-first lg:mr-0 lg:-mt-12 lg:mb-5 lg:w-[58%] lg:self-center"
              >
                {art.length > 1 ? (
                  <CardArt
                    product={art[1]}
                    className="absolute inset-0 origin-bottom translate-x-[14%] rotate-[8deg] shadow-[0_0_0_2px_var(--color-pine)] transition-transform duration-300 ease-settle group-hover:translate-x-[20%] group-hover:rotate-[12deg] lg:translate-x-[18%] lg:rotate-[9deg] lg:group-hover:translate-x-[26%] lg:group-hover:rotate-[13deg]"
                  />
                ) : null}
                <CardArt
                  product={art[0]}
                  className={cn(
                    "relative origin-bottom shadow-[0_0_0_2px_var(--color-pine),3px_4px_0_2px_rgb(18_59_59/0.25)] transition-transform duration-300 ease-settle",
                    art.length > 1 ? "-translate-x-[10%] -rotate-[5deg] group-hover:-rotate-[8deg]" : "-rotate-[3deg]",
                  )}
                />
              </div>

              <div className="flex min-w-0 flex-1 flex-col">
                <h3 className="display-sm">
                  {/* The link's ::after covers the whole tile, so the tile is one big target with a short name. */}
                  <Link
                    href={`/shop?category=${category}`}
                    className="after:absolute after:inset-0 after:rounded-[1.2rem] focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-4 focus-visible:after:outline-ink"
                  >
                    {categoryLabels[category]}
                  </Link>
                </h3>
                <p className="mt-1.5 text-[0.98rem] leading-snug">{tile.blurb}</p>
                {summary.total > 0 ? (
                  <p className="mt-auto pt-4 text-[0.95rem] font-bold">{plural(summary.total, "listing")} in the shop</p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
