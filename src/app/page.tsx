import type { Metadata } from "next";
import { CategoryTiles, type CategorySummary } from "@/components/home/category-tiles";
import { Hero } from "@/components/home/hero";
import { NewArrivals } from "@/components/home/new-arrivals";
import { NewsletterSection } from "@/components/home/newsletter-section";
import { buildReasons } from "@/components/home/reasons";
import { SellBand } from "@/components/home/sell-band";
import { organizationJsonLd, websiteJsonLd } from "@/components/home/structured-data";
import { WhyBuy } from "@/components/home/why-buy";
import { JsonLd } from "@/components/shop/json-ld";
import { siteConfig } from "@/config/site";
import { getFeaturedProducts, getNewArrivals, listProducts } from "@/lib/catalog/queries";
import { PRODUCT_CATEGORIES } from "@/lib/catalog/types";
import { shipsToText } from "@/lib/checkout/ships-to";
import { publicEnv } from "@/lib/env";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/**
 * The home page. It reads nothing from the request (no cookies, no search
 * parameters), and every catalogue read below is cached, so the whole page is
 * prerendered and refreshes when the catalogue changes.
 */
export default async function HomePage() {
  const [featured, arrivals, categories] = await Promise.all([
    getFeaturedProducts(5),
    getNewArrivals(8),
    Promise.all(
      PRODUCT_CATEGORIES.map(async (category): Promise<CategorySummary> => {
        const page = await listProducts({ category, sort: "newest", pageSize: 2 });
        return { category, total: page.total, samples: page.items };
      }),
    ),
  ]);

  // With nothing marked as featured yet, the hero shows the newest listings instead.
  const hand = featured.length > 0 ? featured : arrivals.slice(0, 5);
  // A loose (ungraded) single to draw inside the top loader in the "why buy" block.
  const raw = [...hand, ...arrivals].find((product) => product.category === "singles");
  const shipsTo = siteConfig.commerce.shipsTo.length > 0 ? shipsToText() : null;

  return (
    <>
      <JsonLd data={organizationJsonLd(siteConfig, publicEnv.siteUrl)} />
      <JsonLd data={websiteJsonLd(siteConfig, publicEnv.siteUrl)} />
      <Hero featured={hand} />
      <CategoryTiles summaries={categories} />
      <NewArrivals products={arrivals} />
      <WhyBuy reasons={buildReasons(siteConfig, shipsTo)} sample={raw} />
      <SellBand />
      <NewsletterSection />
    </>
  );
}
