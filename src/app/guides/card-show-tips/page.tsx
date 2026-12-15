import { Prose } from "@/components/content/prose";
import { GuideArt } from "@/components/guides/guide-art";
import { GuidePage, GuideSections, guideLinks, guideMetadata, tocOf } from "@/components/guides/guide-page";
import { lede, sections, sell } from "@/content/guides/card-show-tips";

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
            { name: "In the case", category: "graded", element: "psychic", gradingCompany: "Grade", grade: 9 },
            { name: "On the table", category: "singles", element: "grass" },
          ]}
        />
      }
    >
      <GuideSections sections={sections} />
    </GuidePage>
  );
}
