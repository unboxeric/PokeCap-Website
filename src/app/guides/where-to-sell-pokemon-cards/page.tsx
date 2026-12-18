import { Prose } from "@/components/content/prose";
import { GuideCardRow } from "@/components/guides/figures/guide-card-row";
import { GuidePage, GuideSections, GuideTable, guideLinks, guideMetadata, tocOf } from "@/components/guides/guide-page";
import { lede, optionsTable, sections, sell } from "@/content/guides/where-to-sell-pokemon-cards";
import { PagePhoto } from "@/components/guides/figures/guide-photo";

const SLUG = "where-to-sell-pokemon-cards";

export const metadata = guideMetadata(SLUG);

/** /guides/where-to-sell-pokemon-cards. The words are in src/content/guides/where-to-sell-pokemon-cards.ts. */
export default function WhereToSellGuide() {
  return (
    <GuidePage
      slug={SLUG}
      crumb="Where to sell"
      lede={lede}
      toc={[...tocOf(sections), { id: sell.id, title: sell.heading }]}
      related={guideLinks("old-pokemon-cards", "card-show-tips", "valuable-pokemon-cards")}
      sell={{ id: sell.id, heading: sell.heading, body: <Prose blocks={sell.blocks} /> }}
    >
      <GuideSections sections={sections} after={{
          "short-answer": <GuideTable table={optionsTable} />,
          "card-buyer": (
            <GuideCardRow
              ids={["charizard-ex-151", "latias-ex-chinese-paradise-dragona", "dragonite-promo-wizards", "radiant-alakazam-japanese"]}
              label="Examples of cards we like to buy"
              caption="Real cards, shown as examples of what we like to be offered, from new sets to old promos and Japanese and Chinese prints. None is for sale here."
            />
          ),
        }} />
      <PagePhoto page="where-to-sell-pokemon-cards" />
    </GuidePage>
  );
}
