import { ContentSection } from "@/components/content/content-page";
import { creditLine, safeSourceUrl } from "@/components/motion/media-source";
import { siteConfig } from "@/config/site";
import { allCardExamples, cardAlt } from "@/data/card-examples";
import { photos, videos, type MediaCredit } from "@/data/media";
import { showcaseCards } from "@/data/showcase-cards";

/**
 * "Photo credits": one line for every card photo and every scenery photo and
 * clip on the site. Built from the data files, so it stays accurate when a
 * photo is added or removed there. Other pages link to /about#credits.
 */

/** The single cards drawn on the home page that use a real card photo. */
const cardPhotosOnHomePage = showcaseCards.filter((card) => card.category === "singles" && card.photo);

/** Every photo and clip from the media list. */
const mediaCredits: readonly { id: string; kind: "Photo" | "Video"; credit: MediaCredit }[] = [
  ...photos.map((item) => ({ id: item.id, kind: "Photo" as const, credit: item.credit })),
  ...videos.map((item) => ({ id: item.id, kind: "Video" as const, credit: item.credit })),
];

export function AboutCredits() {
  return (
    <ContentSection id="credits" title="Photo credits" measure={false}>
      <div className="grid grid-cols-1 gap-x-12 gap-y-8 text-[0.95rem] lg:grid-cols-2">
        <div className="flex flex-col gap-3">
          <h3 className="display-sm">Card photos</h3>
          <p className="text-ink-soft">
            The cards shown on this site are © their owners (The Pokémon Company, Nintendo, Creatures and GAME FREAK).
            They appear only as examples of cards we buy. {siteConfig.name} is not affiliated with any of them.
          </p>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-ink-soft">
            {allCardExamples.map((card) => (
              <li key={card.id}>{cardAlt(card)}</li>
            ))}
            {cardPhotosOnHomePage.map((card) => (
              <li key={card.name}>
                {card.name}, {card.setName} {card.cardNumber}
              </li>
            ))}
          </ul>
        </div>

        {mediaCredits.length > 0 ? (
          <div className="flex flex-col gap-3">
            <h3 className="display-sm">Scenery photos and clips</h3>
            <p className="text-ink-soft">
              The nature photos and video clips are public domain or CC0. They are scenery, not our table or events.
              Thank you to the people who shared them.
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
          </div>
        ) : null}
      </div>
    </ContentSection>
  );
}
