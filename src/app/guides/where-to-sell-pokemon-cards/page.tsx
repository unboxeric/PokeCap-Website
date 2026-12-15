import { Prose } from "@/components/content/prose";
import {
  GuidePage,
  GuideSections,
  GuideTable,
  guideLinks,
  guideMetadata,
  tocOf,
} from "@/components/guides/guide-page";
import { lede, optionsTable, sections, sell } from "@/content/guides/where-to-sell-pokemon-cards";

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
      <GuideSections sections={sections} after={{ "short-answer": <GuideTable table={optionsTable} /> }} />
    </GuidePage>
  );
}
