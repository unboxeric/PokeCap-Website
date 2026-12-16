import Link from "next/link";
import { EnvelopeSimpleIcon } from "@phosphor-icons/react/dist/ssr";
import { PhotoBand } from "@/components/motion/photo-band";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

/**
 * "Come and say hi": a band of nature footage with a paper sticker on it,
 * inviting people to our table at a show or to send us a form.
 *
 * The clip is scenery, not our table or an event. Its credit shows on the
 * band and again on /credits.
 */

/** Which clip from src/data/media.ts plays behind the panel. The home page uses the other one. */
export const SAY_HELLO_CLIP = "waterfall-drift";

export function AboutSayHello() {
  return (
    // The wrapper carries the id, so links to /about#say-hello still land here.
    <div id="say-hello" className="scroll-mt-24">
      <PhotoBand
        video={SAY_HELLO_CLIP}
        labelledBy="say-hello-heading"
        height="lg"
        credit
        panelClassName="max-w-lg p-5 sm:p-8"
      >
        <h2 id="say-hello-heading" className="display-md">
          Come and say hi
        </h2>
        <p className="mt-3 text-ink-soft">
          The easiest way to meet us is at our table at a card show. Bring your cards, your questions, or just come and
          talk Pokémon. Not near a show? Send us a form and we will reply {siteConfig.contact.responseTime}.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/schedule" tone="lagoon">
            Where we are next
          </ButtonLink>
          <ButtonLink href="/sell" tone="caramel">
            Sell us your cards
          </ButtonLink>
        </div>

        <p className="mt-5">
          <Link className="link inline-flex min-h-11 items-center" href="/contact">
            Or use the contact form
          </Link>
        </p>

        <p className="mt-2 flex items-start gap-2">
          <EnvelopeSimpleIcon aria-hidden="true" weight="duotone" className="mt-0.5 size-6 shrink-0 text-teal-deep" />
          <span>
            Email{" "}
            <a className="link [overflow-wrap:anywhere]" href={`mailto:${siteConfig.contact.email}`}>
              {siteConfig.contact.email}
            </a>
          </span>
        </p>
      </PhotoBand>
    </div>
  );
}
