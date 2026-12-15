import { ProductCard } from "@/components/cards/product-card";
import { ButtonLink } from "@/components/ui/button";
import type { Product } from "@/lib/catalog/types";

/** The newest in-stock listings, with a way through to the whole shop. */
export function NewArrivals({ products }: { products: Product[] }) {
  return (
    <section aria-labelledby="arrivals-heading" className="shell pt-20 sm:pt-28">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h2 id="arrivals-heading" className="display-lg">
            New arrivals
          </h2>
          <p className="lede mt-3">The latest cards and boxes to go on the shelf.</p>
        </div>
        {products.length > 0 ? (
          <ButtonLink href="/shop" tone="paper" className="max-sm:hidden">
            See all listings
          </ButtonLink>
        ) : null}
      </div>

      {products.length > 0 ? (
        <>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-5 lg:grid-cols-4 lg:gap-x-6">
            {products.map((product) => (
              <li key={product.id} className="flex">
                <ProductCard product={product} className="w-full" />
              </li>
            ))}
          </ul>
          {/* On phones the link sits after the grid, where the thumb is when the list ends. */}
          <p className="mt-10 sm:hidden">
            <ButtonLink href="/shop" tone="paper" className="w-full">
              See all listings
            </ButtonLink>
          </p>
        </>
      ) : (
        <div className="sticker mt-8 max-w-xl p-6">
          <p className="font-bold">Nothing is in stock right now.</p>
          <p className="text-ink-soft mt-1">
            New cards are added as they come in. You can still look through the whole shop.
          </p>
          <ButtonLink href="/shop" tone="paper" className="mt-4">
            Go to the shop
          </ButtonLink>
        </div>
      )}
    </section>
  );
}
