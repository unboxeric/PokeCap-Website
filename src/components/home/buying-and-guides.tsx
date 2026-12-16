import Link from "next/link";
import { ArrowRightIcon, BookOpenTextIcon, StorefrontIcon } from "@phosphor-icons/react/dist/ssr";
import { InView } from "@/components/motion/in-view";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { guide, guidePath } from "@/content/guides/registry";

/** The three guides most people arriving at the home page are looking for. */
const featured = ["old-pokemon-cards", "valuable-pokemon-cards", "where-to-sell-pokemon-cards"].map(guide);

/**
 * Two short things side by side in spirit: a strip saying PokeCap also sells
 * cards face to face (never through this site), and three guide tiles. Titles
 * and one-line summaries come from src/content/guides/registry.ts.
 */
export function BuyingAndGuides() {
  return (
    <>
      <section aria-labelledby="buying-heading" className="shell pt-20 sm:pt-28">
        <div className="sticker flex flex-col gap-x-8 gap-y-5 bg-foam p-6 sm:p-8 md:flex-row md:items-center">
          <StorefrontIcon aria-hidden="true" weight="duotone" className="size-12 shrink-0 text-teal-deep" />
          <div className="min-w-0 flex-1">
            <h2 id="buying-heading" className="display-md">
              Buying from us
            </h2>
            <p className="mt-2 max-w-[60ch] text-ink-soft">
              We sell cards too, face to face: at our table at card shows and at meetups we arrange in{" "}
              {siteConfig.inPerson.meetupArea}. Nothing is sold through this website.
            </p>
          </div>
          <ButtonLink href="/buy" tone="paper" className="self-start md:self-center">
            How buying works
          </ButtonLink>
        </div>
      </section>

      <section aria-labelledby="guides-heading" className="shell pt-16 sm:pt-20">
        <h2 id="guides-heading" className="display-md">
          Guides for card owners
        </h2>
        <ul role="list" className="mt-6 grid gap-5 md:grid-cols-3">
          {featured.map((entry, index) => (
            <InView as="li" key={entry.slug} preset="press" delay={index * 0.07}>
              <Link
                href={guidePath(entry.slug)}
                // Hover and keyboard focus get the same lift, so nobody misses the cue.
                className="sticker group flex h-full min-h-11 flex-col p-5 transition-[translate] duration-200 ease-out hover:-translate-y-1.5 focus-visible:-translate-y-1.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:focus-visible:translate-y-0 sm:p-6"
              >
                <BookOpenTextIcon
                  aria-hidden="true"
                  weight="duotone"
                  className="size-8 origin-bottom-left text-teal-deep transition-[rotate,scale] duration-300 ease-out group-hover:scale-110 group-hover:-rotate-8 group-focus-visible:scale-110 group-focus-visible:-rotate-8 motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-hover:rotate-0 motion-reduce:group-focus-visible:scale-100 motion-reduce:group-focus-visible:rotate-0"
                />
                <span className="mt-3 font-display text-[1.2rem] leading-snug font-bold text-ink">{entry.title}</span>
                <span className="mt-2 flex-1 text-ink-soft">{entry.summary}</span>
                <span aria-hidden="true" className="mt-4 inline-flex items-center gap-1.5 font-bold text-teal-deep">
                  Read the guide
                  <ArrowRightIcon
                    weight="bold"
                    className="size-4 transition-transform group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transition-none"
                  />
                </span>
              </Link>
            </InView>
          ))}
        </ul>
        <p className="mt-5">
          <Link href="/guides" className="link inline-flex min-h-11 items-center">
            All guides
          </Link>
        </p>
      </section>
    </>
  );
}
