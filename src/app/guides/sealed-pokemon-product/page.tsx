import { Prose } from "@/components/content/prose";
import { GuideArt } from "@/components/guides/guide-art";
import { GuidePage, GuideSections, GuideTable, guideLinks, guideMetadata } from "@/components/guides/guide-page";
import { lede, productsTable, sectionOrder, sections, sell } from "@/content/guides/sealed-pokemon-product";
import { PagePhoto } from "@/components/guides/figures/guide-photo";

const SLUG = "sealed-pokemon-product";

export const metadata = guideMetadata(SLUG);

/** /guides/sealed-pokemon-product. The words are in src/content/guides/sealed-pokemon-product.ts. */
export default function SealedProductGuide() {
  return (
    <GuidePage
      slug={SLUG}
      crumb="Sealed product"
      lede={lede}
      toc={sectionOrder}
      related={guideLinks("store-and-ship-pokemon-cards", "old-pokemon-cards", "japanese-pokemon-cards")}
      sell={{ id: sell.id, heading: sell.heading, body: <Prose blocks={sell.blocks} /> }}
      art={
        <GuideArt
          cards={[
            { name: "Booster pack", category: "sealed", element: "lightning" },
            { name: "Booster box", category: "sealed", element: "dragon" },
          ]}
        />
      }
    >
      <GuideSections sections={sections} after={{ kinds: <GuideTable table={productsTable} /> }} />
      <PagePhoto page="sealed-pokemon-product" />
    </GuidePage>
  );
}
