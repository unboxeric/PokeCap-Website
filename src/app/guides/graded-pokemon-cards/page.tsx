import { ProductPhoto } from "@/components/cards/product-photo";
import { ContentSection } from "@/components/content/content-page";
import { Prose } from "@/components/content/prose";
import { FigurePoints } from "@/components/guides/figures/figure-marker";
import { SlabLabelFigure } from "@/components/guides/figures/slab-label-figure";
import { GuideCardRow } from "@/components/guides/figures/guide-card-row";
import { PagePhoto } from "@/components/guides/figures/guide-photo";
import { GuideArt } from "@/components/guides/guide-art";
import { GuidePage, GuideSections, GuideTable, guideLinks, guideMetadata } from "@/components/guides/guide-page";
import {
  companies,
  labelPoints,
  lede,
  rawAgainstGrade,
  rawNotes,
  rawTable,
  readingTheLabel,
  scale,
  scaleNotes,
  scaleTable,
  sectionOrder,
  sell,
  shouldYouGrade,
  whatGradingIs,
} from "@/content/guides/graded-pokemon-cards";
import { gradedPhotos } from "@/data/product-examples";

const SLUG = "graded-pokemon-cards";

export const metadata = guideMetadata(SLUG);

/** /guides/graded-pokemon-cards. The words are in src/content/guides/graded-pokemon-cards.ts. */
export default function GradedPokemonCardsGuide() {
  return (
    <GuidePage
      slug={SLUG}
      crumb="Graded cards"
      lede={lede}
      toc={sectionOrder}
      related={[
        {
          href: "/condition-guide",
          label: "Condition guide",
          detail: "The five grades for loose cards, and how to check a card yourself.",
        },
        ...guideLinks("valuable-pokemon-cards", "store-and-ship-pokemon-cards"),
      ]}
      sell={{ id: sell.id, heading: sell.heading, body: <Prose blocks={sell.blocks} /> }}
      art={
        <GuideArt
          cards={[
            { name: "Raw card", category: "singles", element: "water" },
            {
              name: "Graded card",
              category: "graded",
              element: "fire",
              setName: "Sealed in its case",
              gradingCompany: "Grade",
              grade: 9,
            },
          ]}
        />
      }
    >
      <GuideSections
        sections={[whatGradingIs]}
        after={gradedPhotos.length > 0 ? { [whatGradingIs.id]: <GradedPhotos /> } : undefined}
      />

      <ContentSection id={readingTheLabel.id} title={readingTheLabel.title} measure={false} className="max-w-3xl">
        <Prose blocks={readingTheLabel.intro} className="prose-measure" />
        <div className="grid grid-cols-1 items-start gap-x-8 gap-y-4 sm:grid-cols-[13rem_minmax(0,1fr)]">
          <div>
            <SlabLabelFigure className="mx-auto w-52 sm:w-full" />
            <p className="mt-1 text-center text-[0.95rem] text-ink-soft">{readingTheLabel.figureNote}</p>
          </div>
          <FigurePoints points={labelPoints.map((point) => ({ label: point.label, detail: point.detail }))} />
        </div>
        <Prose blocks={readingTheLabel.outro} className="prose-measure" />
      </ContentSection>

      <GuideSections
        sections={[scale, companies, shouldYouGrade, rawAgainstGrade]}
        after={{
          [shouldYouGrade.id]: (
            <GuideCardRow
              ids={["charizard-ex-151", "umbreon-vmax-evolving-skies", "gengar-ex-firered-leafgreen"]}
              label="Examples of loose cards"
              caption="Real loose cards, shown as examples of cards people wonder about grading. These photos are not graded cards, and none is for sale here."
            />
          ),
          [scale.id]: (
            <>
              <GuideTable table={scaleTable} />
              <Prose blocks={scaleNotes} />
            </>
          ),
          [rawAgainstGrade.id]: (
            <>
              <GuideTable table={rawTable} />
              <Prose blocks={rawNotes} />
            </>
          ),
        }}
      />
      <PagePhoto page="graded-pokemon-cards" />
    </GuidePage>
  );
}

/** Real photos of graded cards in their cases, each with its photographer's credit. */
function GradedPhotos() {
  return (
    <ul role="list" aria-label="Photos of graded cards" className="flex flex-wrap gap-x-8 gap-y-6">
      {gradedPhotos.map((example) => (
        <li key={example.id} className="max-w-[34rem]">
          <ProductPhoto
            example={example}
            sizes="(min-width: 640px) 13rem, 45vw"
            className="grid grid-cols-1 items-start gap-y-3 min-[30rem]:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] min-[30rem]:gap-x-5 sm:grid-cols-[13rem_minmax(0,1fr)] [&>div]:max-w-[13rem] min-[30rem]:[&>figcaption]:mt-0"
          />
        </li>
      ))}
    </ul>
  );
}
