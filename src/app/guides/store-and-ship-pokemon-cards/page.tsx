import { Prose } from "@/components/content/prose";
import { GuideArt } from "@/components/guides/guide-art";
import {
  GuidePage,
  GuideSections,
  GuideTable,
  guideLinks,
  guideMetadata,
  tocOf,
} from "@/components/guides/guide-page";
import { lede, sections, sell, storageRules, suppliesTable } from "@/content/guides/store-and-ship-pokemon-cards";
import { PagePhoto } from "@/components/guides/figures/guide-photo";

const SLUG = "store-and-ship-pokemon-cards";

export const metadata = guideMetadata(SLUG);

/** /guides/store-and-ship-pokemon-cards. The words are in src/content/guides/store-and-ship-pokemon-cards.ts. */
export default function StoreAndShipGuide() {
  return (
    <GuidePage
      slug={SLUG}
      crumb="Store, pack and ship"
      lede={lede}
      toc={[...tocOf(sections), { id: sell.id, title: sell.heading }]}
      related={guideLinks("old-pokemon-cards", "card-show-tips", "graded-pokemon-cards")}
      sell={{ id: sell.id, heading: sell.heading, body: <Prose blocks={sell.blocks} /> }}
      art={
        <GuideArt
          cards={[
            { name: "Sleeved and stacked", category: "accessories", element: "water" },
            { name: "Toploaders", category: "accessories", element: "lightning" },
          ]}
        />
      }
    >
      <GuideSections
        sections={sections}
        after={{
          storage: (
            <>
              <GuideTable table={suppliesTable} />
              <Prose blocks={storageRules} />
            </>
          ),
        }}
      />
      <PagePhoto page="store-and-ship-pokemon-cards" />
    </GuidePage>
  );
}
