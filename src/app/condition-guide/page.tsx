import type { Metadata } from "next";
import { CapBadge } from "@/components/motion/cap-badge";
import { pageMetadata } from "@/lib/seo/page-metadata";
import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, MagnifyingGlassIcon } from "@phosphor-icons/react/dist/ssr";
import { ProductPhoto } from "@/components/cards/product-photo";
import { CheckFigure } from "@/components/content/check-figure";
import { ContentPage, ContentSection, type RelatedLink, type TocEntry } from "@/components/content/content-page";
import { GuideCardRow } from "@/components/guides/figures/guide-card-row";
import { WornCard } from "@/components/content/worn-card";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { ButtonLink } from "@/components/ui/button";
import { Chip, type ChipTone } from "@/components/ui/chip";
import { glassClass } from "@/components/ui/glass";
import { siteConfig } from "@/config/site";
import {
  checkSteps,
  checkTips,
  conditionAnchor,
  conditionDetails,
  describeTips,
  slabFacts,
  type ConditionDetail,
} from "@/content/condition-guide";
import { guide, guidePath } from "@/content/guides/registry";
import { cardAlt, cardExamples } from "@/data/card-examples";
import { gradedPhotos } from "@/data/product-examples";
import type { CardCondition } from "@/lib/cards/types";
import { PagePhoto } from "@/components/guides/figures/guide-photo";

export const metadata: Metadata = pageMetadata({
  title: "Pokémon card condition guide: NM, LP, MP, HP, DMG",
  description:
    "How to check a Pokémon card's condition, and what Near Mint, Lightly Played, Moderately Played, Heavily Played and Damaged mean.",
  path: "/condition-guide",
});

const toc: readonly TocEntry[] = [
  { id: "scale", title: "The five grades at a glance" },
  { id: "check", title: "How to check a card" },
  { id: "grades", title: "Each grade in detail" },
  { id: "describe", title: "Putting it into words" },
  { id: "graded", title: "How graded slabs differ" },
  { id: "sealed", title: "Sealed product" },
];

/** The guide that goes further than the "How graded slabs differ" section below. */
const gradedGuide = guide("graded-pokemon-cards");

const related: readonly RelatedLink[] = [
  { href: "/sell", label: "Sell us your cards", detail: "Tell us what you have and we will reply by email." },
  { href: "/faq", label: "Questions", detail: "Quick answers about offers, photos and getting paid." },
  { href: guidePath(gradedGuide.slug), label: gradedGuide.heading, detail: gradedGuide.summary },
];

/**
 * A colour per grade, from fresh to damaged. The colour is a second cue only:
 * every chip also carries the grade's code, and the name sits beside it.
 */
const gradeTones: Record<CardCondition, ChipTone> = {
  NM: "leaf",
  LP: "aqua",
  MP: "butter",
  HP: "caramel",
  DMG: "berry",
};

/** A grade's short code as a chip, with the full name for screen readers. */
function GradeChip({ grade }: { grade: Pick<ConditionDetail, "code" | "label"> }) {
  return (
    <Chip tone={gradeTones[grade.code]}>
      <span aria-hidden="true">{grade.code}</span>
      <span className="visually-hidden">{grade.label}</span>
    </Chip>
  );
}

/** The five grades side by side, least wear first. Each tile jumps to that grade's detail. */
function GradeScale() {
  return (
    <div>
      <ol role="list" className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-5 sm:gap-x-4">
        {conditionDetails.map((grade) => (
          <li key={grade.code} className="grade-tile relative flex flex-col items-center gap-2 text-center">
            {/* Lifts and leans on hover or focus (`.grade-tile` in globals.css); still under reduced motion. */}
            <div className="grade-tile-card w-full max-w-36">
              <WornCard name={grade.label} wear={grade.wear} className="w-full" />
            </div>
            <Chip tone={gradeTones[grade.code]} aria-hidden="true">
              {grade.code}
            </Chip>
            {/* The link's ::after covers the tile, so the whole tile is one target named by the grade. */}
            <a
              href={`#${conditionAnchor(grade.code)}`}
              className="link inline-flex min-h-11 items-center leading-snug after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-3 focus-visible:after:outline-ink"
            >
              {grade.label}
            </a>
          </li>
        ))}
      </ol>
      <p className="mt-5 hidden items-center gap-3 text-[0.95rem] font-bold text-ink-soft sm:flex" aria-hidden="true">
        Least wear
        <span className="h-0.5 flex-1 rounded-full bg-pine/40" />
        <ArrowRightIcon weight="bold" className="-ml-4 size-5 shrink-0 text-pine/70" />
        Most wear
      </p>
      <p className="mt-4 text-[0.95rem] text-ink-soft">
        The grades run from least wear to most. The pictures are illustrations with the wear exaggerated so it is easy
        to see. They are not photos of real cards.
      </p>
    </div>
  );
}

/** The number that ties a step in the list to its marker on the picture. */
function StepNumber({ number }: { number: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-full border-[length:var(--outline-width)] border-pine bg-butter font-display text-lg font-bold"
    >
      {number}
    </span>
  );
}

function GradeDetail({ grade }: { grade: ConditionDetail }) {
  const anchor = conditionAnchor(grade.code);
  return (
    <li>
      <article
        id={anchor}
        aria-labelledby={`${anchor}-heading`}
        className="glass glass-panel sticker grid scroll-mt-28 grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-4 p-4 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-6 sm:gap-y-2 sm:p-6"
      >
        <WornCard name={grade.label} wear={grade.wear} className="self-start sm:row-span-2" />
        <h3
          id={`${anchor}-heading`}
          className="display-sm flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 self-center sm:self-start"
        >
          {grade.label}
          {/* Read out with the heading ("Near Mint NM"), so the code is tied to its name for everyone. */}
          <Chip tone={gradeTones[grade.code]} className="font-sans tracking-normal">
            {grade.code}
          </Chip>
        </h3>
        {/* Under the picture on a phone; beside it, below the heading, on wider screens. */}
        <div className="col-span-2 min-w-0 sm:col-span-1 sm:col-start-2">
          <p>{grade.summary}</p>
          <dl className="mt-4 flex flex-col gap-3">
            {checkSteps.map((step) => (
              <div key={step.area} className="grid gap-x-4 gap-y-0.5 sm:grid-cols-[10.5rem_minmax(0,1fr)]">
                <dt className="font-bold">{step.label}</dt>
                <dd className="text-ink-soft">{grade.expect[step.area]}</dd>
              </div>
            ))}
            <div className="grid gap-x-4 gap-y-0.5 border-t-2 border-pine/15 pt-3 sm:grid-cols-[10.5rem_minmax(0,1fr)]">
              <dt className="font-bold">The quick test</dt>
              <dd>{grade.quickTest}</dd>
            </div>
          </dl>
        </div>
      </article>
    </li>
  );
}

/** One real card beside the drawn figure, so the four places to look can be found on the real thing. */
const realCard = cardExamples.find((card) => card.id === "umbreon-vmax-evolving-skies") ?? cardExamples[0];

/** One of the owner's own graded slab photos, for "How graded slabs differ". Theirs, so no credit line. */
const slabPhoto = gradedPhotos.find((example) => example.id === "shining-charizard-neo-destiny-psa-8");

export default function ConditionGuidePage() {
  return (
    <ContentPage
      title="Pokémon card condition guide"
      badge={
        <CapBadge tone="caramel" tilt={-10}>
          <MagnifyingGlassIcon weight="duotone" />
        </CapBadge>
      }
      lede={`Condition is one of the things an offer from ${siteConfig.name} depends on most. This guide shows how to check your own cards and how to describe what you find.`}
      toc={toc}
      related={related}
      breadcrumbs={<Breadcrumbs trail={[{ label: "Condition guide", path: "/condition-guide" }]} />}
    >
      <ContentSection id="scale" title="The five grades at a glance" measure={false} className="max-w-3xl">
        <p className="prose-measure">
          A loose card (collectors call it a raw card, or a single) is described with one of five grades. Each grade has
          a short code, which you will see written like this: <GradeChip grade={conditionDetails[0]} />
        </p>
        <GradeScale />
        <GuideCardRow
          ids={["gengar-ex-firered-leafgreen", "dragonite-promo-wizards", "black-kyurem-ex-legendary-treasures"]}
          label="Real cards to look over"
          caption="Real cards you can open large and look over, corners, edges and surface, the way the guide below describes. We have not graded them and they are examples, not for sale."
        />
      </ContentSection>

      <PagePhoto page="condition-guide" />

      <ContentSection id="check" title="How to check a card" measure={false} className="max-w-3xl">
        <p className="prose-measure">
          Wear shows up in four places. Go through them in the same order each time and you will not miss anything. The
          numbers on the picture show where to look.
        </p>
        <div className="grid grid-cols-1 items-start gap-x-10 gap-y-8 sm:grid-cols-[12rem_minmax(0,1fr)]">
          <div className="flex items-start justify-center gap-4 sm:flex-col sm:items-stretch sm:gap-6">
            <CheckFigure className="w-40 shrink-0 sm:mt-2 sm:w-full" />
            {realCard ? (
              <figure className="w-32 shrink-0 sm:w-full sm:px-3.5">
                <Image
                  src={realCard.src}
                  width={realCard.width}
                  height={realCard.height}
                  alt={cardAlt(realCard)}
                  sizes="(min-width: 640px) 10rem, 8rem"
                  className="h-auto w-full rounded-[0.6rem] border-[length:var(--outline-width)] border-pine shadow-sticker-sm"
                />
                <figcaption className="mt-2 text-[0.9rem] leading-snug text-ink-soft">
                  A real card. Check the same four places on yours.
                </figcaption>
              </figure>
            ) : null}
          </div>
          {/* role="list" keeps the list announced as a list in Safari once the default numbers are styled away. */}
          <ol role="list" className="flex flex-col gap-5">
            {checkSteps.map((step, index) => (
              <li key={step.area} className="flex gap-4">
                <StepNumber number={index + 1} />
                <div className="min-w-0">
                  <h3 className="display-sm">
                    <span className="visually-hidden">{index + 1}. </span>
                    {step.label}
                  </h3>
                  <p className="mt-1">{step.how}</p>
                  <p className="mt-1 text-ink-soft">
                    <strong className="text-ink">Look for: </strong>
                    {step.lookFor}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className={`prose-measure p-5 ${glassClass("panel")} sticker-flat`}>
          <h3 className="display-sm">Three things that make it easier</h3>
          <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 marker:text-teal-deep">
            {checkTips.map((tip) => (
              <li key={tip} className="pl-1">
                {tip}
              </li>
            ))}
          </ul>
        </div>
      </ContentSection>

      <ContentSection id="grades" title="Each grade in detail" measure={false} className="max-w-3xl">
        <p className="prose-measure">
          A grade describes wear: what handling, play and storage have done to the card since it left the pack. For each
          grade, here is what you would find in the four places you have just checked.
        </p>
        <ol role="list" className="glass-stage mt-2 flex flex-col gap-6">
          {conditionDetails.map((grade) => (
            <GradeDetail key={grade.code} grade={grade} />
          ))}
        </ol>
      </ContentSection>

      <ContentSection id="describe" title="Putting it into words" measure={false} className="max-w-3xl">
        <p className="prose-measure">
          When you fill in the{" "}
          <Link href="/sell" className="link">
            sell form
          </Link>
          , the description box is where condition goes. You do not have to be an expert.
        </p>
        <ul className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
          {describeTips.map((tip) => (
            <li key={tip.title}>
              <h3 className="display-sm">{tip.title}</h3>
              <p className="mt-2 text-ink-soft">{tip.body}</p>
            </li>
          ))}
        </ul>
        <p className="mt-2">
          <ButtonLink href="/sell" tone="caramel">
            Sell us your cards
          </ButtonLink>
        </p>
      </ContentSection>

      <ContentSection id="graded" title="How graded slabs differ" measure={false} className="max-w-3xl">
        <div className="grid grid-cols-1 items-start gap-x-8 gap-y-6 sm:grid-cols-[minmax(0,1fr)_11rem]">
          <p>
            A graded card has been examined by a card grading company, given a grade and sealed in a hard plastic case.
            Collectors call the case a slab. A slab does not get one of the five grades above. Instead, you describe it
            by what is printed on its label: the company, the grade and the certification number.{" "}
            <Link href={guidePath(gradedGuide.slug)} className="link">
              {gradedGuide.heading}
            </Link>{" "}
            shows how to read a label.
          </p>
          {slabPhoto ? (
            <ProductPhoto
              example={slabPhoto}
              aspect="aspect-[3/5]"
              sizes="(min-width: 640px) 11rem, 10rem"
              className="mx-auto w-40 sm:w-full"
            />
          ) : null}
        </div>
        <ul className="mt-2 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
          {slabFacts.map((fact) => (
            <li key={fact.title}>
              <h3 className="display-sm">{fact.title}</h3>
              <p className="mt-2 text-ink-soft">{fact.body}</p>
            </li>
          ))}
        </ul>
      </ContentSection>

      <ContentSection id="sealed" title="Sealed product">
        <p>
          Sealed product, such as booster packs and boxes, has no condition grade, because there is no loose card to
          look at. Tell us instead whether the factory wrap is intact, and mention any tears in the wrap, dents or
          crushed corners on the box. Our guide to{" "}
          <Link href={guidePath("sealed-pokemon-product")} className="link">
            sealed Pokémon product
          </Link>{" "}
          explains what counts as sealed and how to photograph it.
        </p>
        <p>
          Not sure how to describe something?{" "}
          <Link href="/contact" className="link">
            Send us a message
          </Link>{" "}
          and we will help.
        </p>
      </ContentSection>
    </ContentPage>
  );
}
