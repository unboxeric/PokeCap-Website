import { Prose } from "@/components/content/prose";
import { GuideCardRow } from "@/components/guides/figures/guide-card-row";
import { GuideArt } from "@/components/guides/guide-art";
import { GuidePage, GuideSections, GuideTable, guideLinks, guideMetadata, tocOf } from "@/components/guides/guide-page";
import { choicesTable, lede, sections, sell } from "@/content/guides/old-pokemon-cards";
import { PagePhoto } from "@/components/guides/figures/guide-photo";

const SLUG = "old-pokemon-cards";

export const metadata = guideMetadata(SLUG);

/** /guides/old-pokemon-cards. The words are in src/content/guides/old-pokemon-cards.ts. */
export default function OldPokemonCardsGuide() {
  return (
    <GuidePage
      slug={SLUG}
      crumb="Found old cards"
      lede={lede}
      toc={[...tocOf(sections), { id: sell.id, title: sell.heading }]}
      related={[
        ...guideLinks("valuable-pokemon-cards", "identify-a-pokemon-card"),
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
            { name: "From the binder", category: "singles", element: "water" },
            { name: "Closer look", category: "singles", element: "lightning" },
          ]}
        />
      }
    >
      <GuideSections sections={sections} after={{
          first: (
            <GuideCardRow
              ids={["dragonite-promo-wizards", "gengar-ex-firered-leafgreen", "rayquaza-gold-star", "regice-gold-star"]}
              label="Examples of older cards"
              caption="Real older cards, shown as examples of what turns up in old binders. They are not for sale here."
            />
          ),
          decide: <GuideTable table={choicesTable} />,
        }} />
      <PagePhoto page="old-pokemon-cards" />
    </GuidePage>
  );
}
