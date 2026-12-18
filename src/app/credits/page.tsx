import type { Metadata } from "next";
import { ContentPage, ContentSection, type RelatedLink, type TocEntry } from "@/components/content/content-page";
import { PagePhoto } from "@/components/guides/figures/guide-photo";
import { creditLine, safeSourceUrl } from "@/components/motion/media-source";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { siteConfig } from "@/config/site";
import { allCardExamples, cardAlt } from "@/data/card-examples";
import { photos, videos, type MediaCredit, type VideoClip } from "@/data/media";
import { isCommonsCredit, productExamples, type CommonsCredit, type ProductExample } from "@/data/product-examples";
import { showcaseCards } from "@/data/showcase-cards";
import { pageMetadata } from "@/lib/seo/page-metadata";

/**
 * /credits: who made the photos and fonts on this site, where the short clips
 * came from, and the note about the card photos. Every list is built from the
 * data files (src/data/media.ts, src/data/product-examples.ts,
 * src/data/card-examples.ts, src/data/showcase-cards.ts), so it stays right
 * when a photo is added or removed there. The fonts are listed by hand from
 * src/lib/seo/fonts/README.md.
 */

export const metadata: Metadata = pageMetadata({
  title: "Photo credits",
  description:
    "Who took the photos on the PokeCap website, where its short clips come from, the licences that let us use them, and a note on the card photos and fonts.",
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

/**
 * True when a clip was made for this site from one of the photos in the list
 * (src/data/media.ts gives such a clip that photo's credit). Its line then
 * says so, instead of naming the photographer as the maker of the clip.
 */
function madeFromOurPhoto(clip: VideoClip): boolean {
  return photos.some((item) => item.credit.sourceUrl === clip.credit.sourceUrl);
}

/** Every photo and clip from the media list, with the words of its credit. */
const mediaCredits: readonly { key: string; credit: MediaCredit; text: string }[] = [
  ...photos.map((item) => ({
    key: `photo-${item.id}`,
    credit: item.credit,
    text: `${item.credit.title}. ${creditLine(item.credit)}`,
  })),
  ...videos.map((item) => ({
    key: `video-${item.id}`,
    credit: item.credit,
    text: madeFromOurPhoto(item)
      ? `${item.credit.title}. Clip made for this site from the photo by ${item.credit.author} (${item.credit.licence})`
      : `${item.credit.title}. ${creditLine(item.credit, "Video")}`,
  })),
];

/** The sentence about the clips made from our photos, in the singular while there is only one. */
const madeClipsNote =
  videos.length === 1
    ? "The short clip was made for this site from one of these photos."
    : "The short clips were made for this site from some of these photos.";

/** The first words of the section, which depend on where the clips came from. */
const sceneryIntro =
  videos.length > 0 && videos.every(madeFromOurPhoto)
    ? `The nature photos are public domain or CC0, shared freely by the people below. ${madeClipsNote}`
    : "The nature photos and short clips are public domain or CC0, shared freely by the people below.";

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

/** True when some examples of this kind are photos the owner supplied. */
const hasSuppliedPhotos = (kind: ProductExample["kind"]) =>
  productExamples.some((example) => example.kind === kind && example.credit.kind === "owner");
const hasSuppliedSealedPhotos = hasSuppliedPhotos("sealed");
const hasSuppliedGradedPhotos = hasSuppliedPhotos("graded");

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
        <p>{sceneryIntro} They are scenery: none of them shows our table, our cards or one of our events.</p>
        <ul className="flex flex-col gap-1">
          {mediaCredits.map(({ key, credit, text }) => {
            const href = safeSourceUrl(credit.sourceUrl);
            return (
              <li key={key}>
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
          The photos of sealed product and graded cards are examples of the kinds of thing we buy, not our stock:
          nothing in them is for sale here.
        </p>
        {productSources.length > 0 ? (
          <>
            <p>These photos come from Wikimedia Commons, shared under the licences below.</p>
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
          </>
        ) : null}
        {hasSuppliedSealedPhotos ? (
          <p>
            The photos of sealed boxes and packs were supplied by {siteConfig.name}. The packaging and its artwork are ©
            The Pokémon Company, Nintendo, Creatures and GAME FREAK.
          </p>
        ) : null}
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

      <PagePhoto page="credits" />
    </ContentPage>
  );
}
