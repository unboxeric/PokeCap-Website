import { ContentSection } from "@/components/content/content-page";
import { Prose } from "@/components/content/prose";
import { CardAnatomyFigure } from "@/components/guides/figures/card-anatomy-figure";
import { CardExamplePhoto } from "@/components/guides/figures/card-example-photo";
import { FigurePoints } from "@/components/guides/figures/figure-marker";
import { GuideArt } from "@/components/guides/guide-art";
import { glassClass } from "@/components/ui/glass";
import { GuidePage, GuideSections, guideLinks, guideMetadata } from "@/components/guides/guide-page";
import {
  anatomyPoints,
  exampleNote,
  fourThings,
  languages,
  layoutExamples,
  lede,
  newerCards,
  olderCards,
  sectionOrder,
  versions,
  whereToLook,
  writeItDown,
  type LayoutExample,
} from "@/content/guides/identify-a-pokemon-card";
import type { ContentSection as SectionData } from "@/content/rich-text";
import { PagePhoto } from "@/components/guides/figures/guide-photo";

const SLUG = "identify-a-pokemon-card";

export const metadata = guideMetadata(SLUG);

/** One of the two drawings, with its name underneath. */
function LayoutDrawing({ layout, label }: { layout: "older" | "newer"; label: string }) {
  return (
    <div className="mx-auto w-full max-w-72">
      <CardAnatomyFigure layout={layout} />
      {/* The drawing is decoration; this label is ordinary text so everyone gets it. */}
      <p className="text-center font-bold">{label}</p>
    </div>
  );
}

/** A section of text with a photo of a real card beside it (under it on a phone). */
function SectionWithPhoto({ section }: { section: SectionData }) {
  const example: LayoutExample | undefined = layoutExamples.find((item) => item.section === section.id);
  return (
    <ContentSection id={section.id} title={section.title} measure={false} className="max-w-3xl">
      <div className="grid grid-cols-1 items-start gap-x-10 gap-y-6 sm:grid-cols-[minmax(0,1fr)_11rem]">
        <Prose blocks={section.blocks} />
        {example ? <CardExamplePhoto cardId={example.cardId} note={example.note} disclaimer={exampleNote} /> : null}
      </div>
    </ContentSection>
  );
}

/** /guides/identify-a-pokemon-card. The words are in src/content/guides/identify-a-pokemon-card.ts. */
export default function IdentifyAPokemonCardGuide() {
  return (
    <GuidePage
      slug={SLUG}
      crumb="Find the set and number"
      lede={lede}
      toc={sectionOrder}
      related={[
        ...guideLinks("valuable-pokemon-cards", "old-pokemon-cards"),
        {
          href: "/condition-guide",
          label: "Condition guide",
          detail: "How to check a card's corners, edges and surface, and the five grades.",
        },
      ]}
      art={
        <GuideArt
          cards={[
            { name: "Which card is it?", category: "singles", element: "psychic" },
            { name: "Name, set, number", category: "singles", element: "grass" },
          ]}
        />
      }
    >
      <GuideSections sections={[fourThings]} />

      <ContentSection id={whereToLook.id} title={whereToLook.title} measure={false} className="max-w-3xl">
        <Prose blocks={whereToLook.intro} className="prose-measure" />
        <div className="grid grid-cols-1 gap-x-6 gap-y-6 min-[26rem]:grid-cols-2">
          <LayoutDrawing layout="older" label="An older layout" />
          <LayoutDrawing layout="newer" label="A newer layout" />
        </div>
        <p className="text-[0.95rem] text-ink-soft">{whereToLook.figureNote}</p>
        <FigurePoints
          className="prose-measure mt-2"
          points={anatomyPoints.map((point) => ({ label: point.label, detail: point.where }))}
        />
        <div className="glass-stage glass-stage-cool prose-measure mt-2">
          <div className={`p-5 ${glassClass("panel")}`}>
            <h3 className="display-sm">{whereToLook.oddNumbers.title}</h3>
            <Prose blocks={whereToLook.oddNumbers.blocks} className="mt-3" />
          </div>
        </div>
      </ContentSection>

      <SectionWithPhoto section={olderCards} />
      <SectionWithPhoto section={newerCards} />

      <GuideSections sections={[versions, languages]} />

      <ContentSection id={writeItDown.id} title={writeItDown.title} blocks={writeItDown.intro}>
        <ul className={`flex flex-col gap-2 p-5 ${glassClass("panel")} sticker-cocoa`}>
          {writeItDown.examples.map((example) => (
            <li key={example} className="font-semibold">
              {example}
            </li>
          ))}
        </ul>
        <p className="text-[0.95rem] text-ink-soft">{writeItDown.examplesNote}</p>
        <Prose blocks={writeItDown.outro} />
      </ContentSection>
      <PagePhoto page="identify-a-pokemon-card" />
    </GuidePage>
  );
}
