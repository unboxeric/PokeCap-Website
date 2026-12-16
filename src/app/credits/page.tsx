import type { Metadata } from "next";
import { ContentPage, ContentSection, type RelatedLink, type TocEntry } from "@/components/content/content-page";
import { creditLine, safeSourceUrl } from "@/components/motion/media-source";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { siteConfig } from "@/config/site";
import { allCardExamples, cardAlt } from "@/data/card-examples";
import { photos, videos, type MediaCredit } from "@/data/media";
import { isCommonsCredit, productExamples, type CommonsCredit, type ProductExample } from "@/data/product-examples";
import { showcaseCards } from "@/data/showcase-cards";
import { pageMetadata } from "@/lib/seo/page-metadata";

/**
 * /credits: who made the photos, clips and fonts on this site, and the note
 * about the card photos. Every list is built from the data files
 * (src/data/media.ts, src/data/product-examples.ts, src/data/card-examples.ts,
 * src/data/showcase-cards.ts),
 * so it stays right when a photo is added or removed there. The fonts are
 * listed by hand from src/lib/seo/fonts/README.md.
 */

export const metadata: Metadata = pageMetadata({
  title: "Photo credits",
  description:
    "Who took the nature and product photos and clips on the PokeCap website, the licences that let us use them, and a note on the card photos and fonts.",
  path: "/credits",
});

const toc: readonly TocEntry[] = [
  { id: "scenery", title: "Nature photos and clips" },
  { id: "products", title: "Sealed product and graded cards" },
  { id: "cards", title: "Card photos" },
  { id: "fonts", title: "Fonts and icons" },
];

const related: readonly RelatedLink[] = [
  { href: "/about", label: "About us", detail: "Who we are: five friends in Ottawa who love the game." },
  { href: "/privacy", label: "Privacy", detail: "What the site knows about you, and what it does not." },
  { href: "/terms", label: "Terms", detail: "The rules for using the site and its forms." },
];

/** Every photo and clip from the media list. */
const mediaCredits: readonly { id: string; kind: "Photo" | "Video"; credit: MediaCredit }[] = [
  ...photos.map((item) => ({ id: item.id, kind: "Photo" as const, credit: item.credit })),
  ...videos.map((item) => ({ id: item.id, kind: "Video" as const, credit: item.credit })),
];

/** A product photo from Wikimedia Commons, with its credit narrowed so it can be listed. */
type CommonsExample = ProductExample & { credit: CommonsCredit };

/**
 * The Commons product photos grouped by the file they come from, because
 * several examples can be cropped from one photo. Photos the owner supplied
 * are not Commons files, so they are left out here and get one line instead.
 */
const productSources: readonly { credit: CommonsCredit; examples: readonly CommonsExample[] }[] = [
  ...Map.groupBy(
    productExamples.filter((example): example is CommonsExample => isCommonsCredit(example.credit)),
    (example) => example.credit.sourceUrl,
  ).values(),
].map((examples) => ({ credit: examples[0]!.credit, examples }));

/** True when some graded examples are photos the owner supplied. */
const hasSuppliedGradedPhotos = productExamples.some(
  (example) => example.kind === "graded" && example.credit.kind === "owner",
);

/** The single cards drawn on the site that use a real card photo. */
const showcaseCardPhotos = showcaseCards.filter((card) => card.category === "singles" && card.photo);

const fonts = [
  { name: "DynaPuff", use: "headings and buttons" },
  { name: "Atkinson Hyperlegible Next", use: "everything else" },
] as const;

export default function CreditsPage() {
  return (
    <ContentPage
      title="Photo credits"
      lede="Thank you to the people whose work makes this site look the way it does. Here is who made what, and the licence that lets us use it."
      toc={toc}
      related={related}
      breadcrumbs={<Breadcrumbs trail={[{ label: "Photo credits", path: "/credits" }]} />}
    >
      <ContentSection id="scenery" title="Nature photos and clips">
        <p>
          The nature photos and short clips are public domain or CC0, shared freely by the people below. They are
          scenery: none of them shows our table, our cards or one of our events.
        </p>
        <ul className="flex flex-col gap-1">
          {mediaCredits.map(({ id, kind, credit }) => {
            const href = safeSourceUrl(credit.sourceUrl);
            const text = `${credit.title}. ${creditLine(credit, kind)}`;
            return (
              <li key={`${kind}-${id}`}>
                {href ? (
                  <a
                    className="link inline-flex min-h-11 items-center [overflow-wrap:anywhere]"
                    href={href}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {text}
                    <span className="visually-hidden"> (opens in a new tab)</span>
                  </a>
                ) : (
                  text
                )}
              </li>
            );
          })}
        </ul>
      </ContentSection>

      <ContentSection id="products" title="Sealed product and graded cards">
        <p>
          The photos of sealed boxes and packs come from Wikimedia Commons, shared under the licences below. They are
          examples of the kinds of thing we buy, not our stock: nothing in them is for sale here.
        </p>
        <ul className="flex flex-col gap-3">
          {productSources.map(({ credit, examples }) => {
            const href = safeSourceUrl(credit.sourceUrl);
            const licenceHref = credit.licenceUrl ? safeSourceUrl(credit.licenceUrl) : null;
            const cropped = examples.some((example) => example.credit.cropped);
            return (
              <li key={credit.sourceUrl}>
                {href ? (
                  <a
                    className="link inline-flex min-h-11 items-center [overflow-wrap:anywhere]"
                    href={href}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {credit.fileTitle}, by {credit.author}
                    <span className="visually-hidden"> (opens in a new tab)</span>
                  </a>
                ) : (
                  `${credit.fileTitle}, by ${credit.author}`
                )}
                <span className="block text-ink-soft">
                  Licence:{" "}
                  {licenceHref ? (
                    <a className="link" href={licenceHref} rel="noopener noreferrer" target="_blank">
                      {credit.licence}
                      <span className="visually-hidden"> (opens in a new tab)</span>
                    </a>
                  ) : (
                    credit.licence
                  )}
                  . Shown as: {examples.map((example) => example.title.toLowerCase()).join(", ")}
                  {cropped ? ", each cropped from the photo" : ""}.
                </span>
              </li>
            );
          })}
        </ul>
        {hasSuppliedGradedPhotos ? (
          <p>
            The photos of graded cards in their cases were supplied by {siteConfig.name}. They show cards as examples,
            not stock.
          </p>
        ) : null}
      </ContentSection>

      <ContentSection id="cards" title="Card photos">
        <p>
          The Pokémon cards shown on this site are © their owners (The Pokémon Company, Nintendo, Creatures and GAME
          FREAK). They appear only as examples of the kinds of cards we like to buy, never as stock for sale.{" "}
          {siteConfig.name} is not affiliated with any of these companies.
        </p>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-ink-soft">
          {allCardExamples.map((card) => (
            <li key={card.id}>{cardAlt(card)}</li>
          ))}
          {showcaseCardPhotos.map((card) => (
            <li key={card.name}>
              {card.name}, {card.setName} {card.cardNumber}
            </li>
          ))}
        </ul>
        <p className="text-[0.95rem] text-ink-soft">{siteConfig.legalNotice}</p>
      </ContentSection>

      <ContentSection id="fonts" title="Fonts and icons">
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {fonts.map((font) => (
            <li key={font.name}>
              {font.name}, used for {font.use}. From Google Fonts, under the SIL Open Font License 1.1.
            </li>
          ))}
          <li>The icons are from Phosphor Icons, under the MIT License.</li>
        </ul>
        <p>
          <a
            className="link inline-flex min-h-11 items-center"
            href="https://openfontlicense.org"
            rel="noopener noreferrer"
            target="_blank"
          >
            Read the SIL Open Font License
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        </p>
      </ContentSection>
    </ContentPage>
  );
}
