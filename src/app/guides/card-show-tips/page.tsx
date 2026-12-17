import { Prose } from "@/components/content/prose";
import { GuideCardRow } from "@/components/guides/figures/guide-card-row";
import { GuideArt } from "@/components/guides/guide-art";
import { GuidePage, GuideSections, guideLinks, guideMetadata, tocOf } from "@/components/guides/guide-page";
import { lede, sections, sell } from "@/content/guides/card-show-tips";
import { PagePhoto } from "@/components/guides/figures/guide-photo";

const SLUG = "card-show-tips";

export const metadata = guideMetadata(SLUG);

/** /guides/card-show-tips. The words are in src/content/guides/card-show-tips.ts. */
export default function CardShowTipsGuide() {
  return (
    <GuidePage
      slug={SLUG}
      crumb="Your first card show"
      lede={lede}
      toc={[...tocOf(sections), { id: sell.id, title: sell.heading }]}
      related={[
        { href: "/schedule", label: "Vending schedule", detail: "The shows where we have a table next." },
        ...guideLinks("where-to-sell-pokemon-cards", "store-and-ship-pokemon-cards"),
      ]}
      sell={{ id: sell.id, heading: sell.heading, body: <Prose blocks={sell.blocks} /> }}
      art={
        <GuideArt
          cards={[
            { name: "On the table", category: "singles", element: "grass" },
            {
              name: "Milotic ex",
              category: "singles",
              element: "water",
              photo: "/cards/milotic-ex-indonesian-surging-sparks.webp",
            },
          ]}
        />
      }
    >
      <GuideSections
        sections={sections}
        after={{
          bring: (
            <GuideCardRow
              ids={["gengar-ex-firered-leafgreen", "black-kyurem-ex-legendary-treasures", "regice-gold-star"]}
              label="Examples of cards people bring to shows"
              caption="Real cards, shown as examples of what you might bring along. They are not for sale here."
            />
          ),
        }}
      />
      <PagePhoto page="card-show-tips" />
    </GuidePage>
  );
}
