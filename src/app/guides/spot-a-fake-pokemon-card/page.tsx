import { Prose } from "@/components/content/prose";
import { GuideCardRow } from "@/components/guides/figures/guide-card-row";
import { GuideArt } from "@/components/guides/guide-art";
import { GuidePage, GuideSections, GuideTable, guideLinks, guideMetadata } from "@/components/guides/guide-page";
import { checksTable, lede, sectionOrder, sections, sell } from "@/content/guides/spot-a-fake-pokemon-card";
import { PagePhoto } from "@/components/guides/figures/guide-photo";

const SLUG = "spot-a-fake-pokemon-card";

export const metadata = guideMetadata(SLUG);

/** /guides/spot-a-fake-pokemon-card. The words are in src/content/guides/spot-a-fake-pokemon-card.ts. */
export default function SpotAFakeGuide() {
  return (
    <GuidePage
      slug={SLUG}
      crumb="Spot a fake"
      lede={lede}
      toc={sectionOrder}
      related={guideLinks("identify-a-pokemon-card", "japanese-pokemon-cards", "graded-pokemon-cards")}
      sell={{ id: sell.id, heading: sell.heading, body: <Prose blocks={sell.blocks} /> }}
      art={
        <GuideArt
          cards={[
            { name: "The real one", category: "singles", element: "psychic" },
            { name: "Compare closely", category: "singles", element: "grass" },
          ]}
        />
      }
    >
      <GuideSections
        sections={sections}
        after={{
          first: (
            <GuideCardRow
              ids={["charizard-ex-151", "gengar-ex-firered-leafgreen", "chansey-base-set-1st-edition"]}
              label="Real cards from different years"
              caption="Real cards from different years, shown as examples of genuine print to compare against. None is for sale here."
            />
          ),
          checks: <GuideTable table={checksTable} />,
        }}
      />
      <PagePhoto page="spot-a-fake-pokemon-card" />
    </GuidePage>
  );
}
