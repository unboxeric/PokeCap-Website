import { ProductCredits, ProductPhoto } from "@/components/cards/product-photo";
import { Prose } from "@/components/content/prose";
import { GuidePage, GuideSections, GuideTable, guideLinks, guideMetadata } from "@/components/guides/guide-page";
import { lede, productsTable, sectionOrder, sections, sell } from "@/content/guides/sealed-pokemon-product";
import { PagePhoto } from "@/components/guides/figures/guide-photo";
import { sealedPhotos } from "@/data/product-examples";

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
    >
      <GuideSections
        sections={sections}
        after={{
          kinds: (
            <>
              <GuideTable table={productsTable} />
              {sealedPhotos.length > 0 ? <SealedPhotos /> : null}
            </>
          ),
        }}
      />
      <PagePhoto page="sealed-pokemon-product" />
    </GuidePage>
  );
}

/**
 * Real photos of sealed product (src/data/product-examples.ts), as examples
 * of what we buy: never stock, never priced. They are product shots the owner
 * supplied, so they carry no credit line (ProductCredits shows one only for a
 * Commons photo). The extra space on top keeps the table's shadow off the photos.
 */
function SealedPhotos() {
  return (
    <div className="mt-3">
      <ul
        role="list"
        aria-label="Examples of sealed product"
        className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4"
      >
        {sealedPhotos.map((example) => (
          <li key={example.id}>
            <ProductPhoto example={example} aspect="aspect-square" showCredit={false} />
          </li>
        ))}
      </ul>
      <ProductCredits examples={sealedPhotos} className="mt-3" />
      <p className="text-[0.95rem] text-ink-soft">
        Real sealed product, shown as examples of what we buy. None of it is for sale here.
      </p>
    </div>
  );
}
