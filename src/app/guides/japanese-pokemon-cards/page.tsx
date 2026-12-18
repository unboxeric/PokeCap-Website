import { Prose } from "@/components/content/prose";
import { GuideCardRow } from "@/components/guides/figures/guide-card-row";
import { GuideArt } from "@/components/guides/guide-art";
import { GuidePage, GuideSections, GuideTable, guideLinks, guideMetadata } from "@/components/guides/guide-page";
import { differencesTable, lede, sectionOrder, sections, sell } from "@/content/guides/japanese-pokemon-cards";
import { PagePhoto } from "@/components/guides/figures/guide-photo";

const SLUG = "japanese-pokemon-cards";

export const metadata = guideMetadata(SLUG);

/** /guides/japanese-pokemon-cards. The words are in src/content/guides/japanese-pokemon-cards.ts. */
export default function JapaneseCardsGuide() {
  return (
    <GuidePage
      slug={SLUG}
      crumb="Japanese cards"
      lede={lede}
      toc={sectionOrder}
      related={guideLinks("identify-a-pokemon-card", "spot-a-fake-pokemon-card", "sealed-pokemon-product")}
      sell={{ id: sell.id, heading: sell.heading, body: <Prose blocks={sell.blocks} /> }}
      art={
        <GuideArt
          cards={[
            { name: "Japanese print", category: "singles", element: "fire" },
            { name: "English print", category: "singles", element: "water" },
          ]}
        />
      }
    >
      <GuideSections
        sections={sections}
        after={{
          recognise: (
            <GuideCardRow
              ids={["radiant-alakazam-japanese", "latias-ex-chinese-paradise-dragona", "charizard-ex-151"]}
              label="Cards in Japanese, Chinese and English"
              caption="A Japanese card, a Traditional Chinese card and an English card, shown as examples of how the languages look. None is for sale here."
            />
          ),
          organised: <GuideTable table={differencesTable} />,
        }}
      />
      <PagePhoto page="japanese-pokemon-cards" />
    </GuidePage>
  );
}
