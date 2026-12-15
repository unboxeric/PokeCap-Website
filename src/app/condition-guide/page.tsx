import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import { CardArt } from "@/components/cards/card-art";
import { ContentPage, ContentSection, type RelatedLink, type TocEntry } from "@/components/content/content-page";
import { WornCard } from "@/components/content/worn-card";
import { ButtonLink } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { siteConfig } from "@/config/site";
import { conditionAnchor, conditionDetails, slabFacts, type ConditionDetail } from "@/content/condition-guide";

export const metadata: Metadata = {
  title: "Card condition guide",
  description: `What Near Mint, Lightly Played, Moderately Played, Heavily Played and Damaged mean at ${siteConfig.name}, what to expect of each grade, and how graded slabs differ.`,
  alternates: { canonical: "/condition-guide" },
};

const toc: readonly TocEntry[] = [
  { id: "scale", title: "The five grades at a glance" },
  { id: "grades", title: "Each grade in detail" },
  { id: "graded", title: "How graded slabs differ" },
  { id: "sealed", title: "Sealed product and supplies" },
  { id: "before-you-buy", title: "Before you buy" },
];

const related: readonly RelatedLink[] = [
  { href: "/shop?category=singles", label: "Shop singles", detail: "Every single card is listed with its condition grade." },
  { href: "/shipping-returns", label: "Shipping and returns", detail: "What to do if a card is not as described." },
  { href: "/faq", label: "Questions", detail: "Quick answers about ordering, shipping and selling." },
];

/** The three areas every grade is described by, in the order they are shown. */
const areas = [
  { key: "edges", label: "Corners and edges" },
  { key: "surface", label: "Surface" },
  { key: "shape", label: "Creases and bends" },
] as const;

/** The same chip a listing shows, with the full name for screen readers. */
function GradeChip({ grade }: { grade: Pick<ConditionDetail, "code" | "label"> }) {
  return (
    <Chip tone="aqua">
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
          <li key={grade.code} className="relative flex flex-col items-center gap-2 text-center">
            <WornCard name={grade.label} wear={grade.wear} className="w-full max-w-36" />
            <Chip tone="aqua" aria-hidden="true">
              {grade.code}
            </Chip>
            {/* The link's ::after covers the tile, so the whole tile is one target named by the grade. */}
            <a
              href={`#${conditionAnchor(grade.code)}`}
              className="link leading-snug after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-3 focus-visible:after:outline-ink"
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

function GradeDetail({ grade }: { grade: ConditionDetail }) {
  const anchor = conditionAnchor(grade.code);
  return (
    <li>
      <article
        id={anchor}
        aria-labelledby={`${anchor}-heading`}
        className="sticker grid scroll-mt-28 grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-4 p-4 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-6 sm:gap-y-2 sm:p-6"
      >
        <WornCard name={grade.label} wear={grade.wear} className="self-start sm:row-span-2" />
        <h3
          id={`${anchor}-heading`}
          className="display-sm flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 self-center sm:self-start"
        >
          {grade.label}
          {/* Read out with the heading ("Near Mint NM"), so the code is tied to its name for everyone. */}
          <Chip tone="aqua" className="font-sans tracking-normal">
            {grade.code}
          </Chip>
        </h3>
        {/* Under the picture on a phone; beside it, below the heading, on wider screens. */}
        <div className="col-span-2 min-w-0 sm:col-span-1 sm:col-start-2">
          <p>{grade.summary}</p>
          <dl className="mt-4 flex flex-col gap-3">
            {areas.map((area) => (
              <div key={area.key} className="grid gap-x-4 gap-y-0.5 sm:grid-cols-[10.5rem_minmax(0,1fr)]">
                <dt className="font-bold">{area.label}</dt>
                <dd className="text-ink-soft">{grade.expect[area.key]}</dd>
              </div>
            ))}
            <div className="grid gap-x-4 gap-y-0.5 border-t-2 border-pine/15 pt-3 sm:grid-cols-[10.5rem_minmax(0,1fr)]">
              <dt className="font-bold">Usually suits</dt>
              <dd className="text-ink-soft">{grade.suits}</dd>
            </div>
          </dl>
        </div>
      </article>
    </li>
  );
}

export default function ConditionGuidePage() {
  return (
    <ContentPage
      title="Card condition guide"
      lede={`Every single card at ${siteConfig.name} is listed with a condition grade. This guide shows what each grade means, so you know what will arrive before you order.`}
      toc={toc}
      related={related}
    >
      <ContentSection id="scale" title="The five grades at a glance" measure={false} className="max-w-3xl">
        <p className="prose-measure">
          A loose card (collectors call it a raw card, or a single) gets one of five grades. On a listing the grade
          appears as a short code, like this: <GradeChip grade={conditionDetails[0]} />
        </p>
        <GradeScale />
      </ContentSection>

      <ContentSection id="grades" title="Each grade in detail" measure={false} className="max-w-3xl">
        <p className="prose-measure">
          A grade describes wear: what handling, play and storage have done to the card since it left the pack. For each
          grade, here is what to expect at the corners and edges, on the surface, and in the shape of the card.
        </p>
        <ol role="list" className="mt-2 flex flex-col gap-6">
          {conditionDetails.map((grade) => (
            <GradeDetail key={grade.code} grade={grade} />
          ))}
        </ol>
      </ContentSection>

      <ContentSection id="graded" title="How graded slabs differ" measure={false} className="max-w-3xl">
        <div className="grid grid-cols-1 items-start gap-x-8 gap-y-6 sm:grid-cols-[minmax(0,1fr)_11rem]">
          <p>
            A graded card has been examined by a card grading company, given a grade out of 10 and sealed in a hard
            plastic case. Collectors call the case a slab. Slabs do not get one of the five grades above. Instead, the
            listing shows the grading company and its number, in a chip like this:{" "}
            <Chip tone="caramel">Company 9</Chip>
          </p>
          <CardArt
            className="mx-auto w-40 sm:w-full"
            product={{
              name: "Graded card",
              category: "graded",
              element: "fire",
              setName: "Sealed in its case",
              cardNumber: null,
              gradingCompany: "Grade",
              grade: 9,
            }}
          />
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

      <ContentSection id="sealed" title="Sealed product and supplies">
        <p>
          Sealed product, such as packs and boxes, is sold unopened in the wrap it left the factory in. There is no
          loose card to grade, so sealed listings have no condition grade.
        </p>
        <p>Sleeves and other supplies are sold new, so they have no condition grade either.</p>
      </ContentSection>

      <ContentSection id="before-you-buy" title="Before you buy">
        <ul className="flex list-disc flex-col gap-2.5 pl-6 marker:text-teal-deep">
          <li className="pl-1">
            Read the listing&apos;s description as well as its grade. Anything particular to that card is noted there.
          </li>
          <li className="pl-1">
            A listing without photos shows a drawn placeholder, not the card itself. If you would like to see the exact
            card,{" "}
            <Link href="/contact" className="link">
              send us a message
            </Link>{" "}
            and ask.
          </li>
          <li className="pl-1">
            If a card arrives and does not match the grade it was sold with, tell us. The{" "}
            <Link href="/shipping-returns#not-as-described" className="link">
              shipping and returns page
            </Link>{" "}
            explains what to do.
          </li>
        </ul>
        <p className="mt-2">
          <ButtonLink href="/shop?category=singles" tone="lagoon">
            Browse single cards
          </ButtonLink>
        </p>
      </ContentSection>
    </ContentPage>
  );
}
