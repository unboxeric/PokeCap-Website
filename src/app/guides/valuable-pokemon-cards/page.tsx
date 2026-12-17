import { Prose } from "@/components/content/prose";
import { CardExamplePhoto } from "@/components/guides/figures/card-example-photo";
import { GuideCardRow } from "@/components/guides/figures/guide-card-row";
import { GuideArt } from "@/components/guides/guide-art";
import {
  GuidePage,
  GuideSections,
  GuideTable,
  guideLinks,
  guideMetadata,
  tocOf,
} from "@/components/guides/guide-page";
import { clueExample, erasTable, lede, sections, sell } from "@/content/guides/valuable-pokemon-cards";
import { PagePhoto } from "@/components/guides/figures/guide-photo";

const SLUG = "valuable-pokemon-cards";

export const metadata = guideMetadata(SLUG);

/** /guides/valuable-pokemon-cards. The words are in src/content/guides/valuable-pokemon-cards.ts. */
export default function ValuablePokemonCardsGuide() {
  return (
    <GuidePage
      slug={SLUG}
      crumb="Cards worth a closer look"
      lede={lede}
      toc={[...tocOf(sections), { id: sell.id, title: sell.heading }]}
      related={[
        ...guideLinks("identify-a-pokemon-card", "graded-pokemon-cards"),
        {
          href: "/condition-guide",
          label: "Condition guide",
          detail: "How to check a card's corners, edges and surface, and the five grades.",
        },
      ]}
      sell={{ id: sell.id, heading: sell.heading, body: <Prose blocks={sell.blocks} /> }}
      art={
        <GuideArt
          cards={[
            { name: "Ordinary", category: "singles", element: "colorless" },
            { name: "Worth a look", category: "singles", element: "fire" },
          ]}
        />
      }
    >
      <GuideSections
        sections={sections}
        after={{
          clues: (
            <CardExamplePhoto
              cardId={clueExample.cardId}
              note={clueExample.note}
              disclaimer={clueExample.disclaimer}
              beside
              className="mt-2"
            />
          ),
          wanted: (
            // Not the Umbreon: it is the clue example below, and no photo shows twice on a page.
            <GuideCardRow
              ids={[
                "lugia-aquapolis",
                "rayquaza-gold-star",
                "radiant-alakazam-japanese",
                "black-kyurem-ex-legendary-treasures",
              ]}
              label="Examples of cards worth a closer look"
              caption="Real cards of the kinds we like to see, shown as examples. Looking like one of these is not a promise of anything, and none is for sale here."
            />
          ),
          "older-newer": <GuideTable table={erasTable} />,
        }}
      />
      <PagePhoto page="valuable-pokemon-cards" />
    </GuidePage>
  );
}
