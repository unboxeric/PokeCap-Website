import Link from "next/link";
import { ArrowSquareOutIcon, EnvelopeSimpleIcon, InstagramLogoIcon } from "@phosphor-icons/react/dist/ssr";
import { PhotoBand } from "@/components/motion/photo-band";
import { capClass } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { socialProfiles } from "@/content/facts";

/**
 * "Say hello": a band of nature footage with a paper sticker on it holding
 * the ways to reach PokeCap, with the Instagram profile given pride of place.
 *
 * The clip is scenery, not PokeCap's table or an event. Its credit shows on
 * the band and again in the "Photo credits" section.
 */

/** Which clip from src/data/media.ts plays behind the panel. The home page uses the other one. */
export const SAY_HELLO_CLIP = "waterfall-drift";

/** "https://www.instagram.com/pokecapcollects/" -> "@pokecapcollects". Null if the link has no profile name. */
export function instagramHandle(href: string): string | null {
  try {
    const name = new URL(href).pathname.split("/").find(Boolean);
    return name ? `@${name}` : null;
  } catch {
    return null;
  }
}

export function AboutSayHello() {
  const socials = socialProfiles();
  const instagram = socials.find((profile) => profile.key === "instagram");
  const others = socials.filter((profile) => profile.key !== "instagram");
  const handle = instagram ? instagramHandle(instagram.href) : null;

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
          Say hello
        </h2>
        <p className="mt-3 text-ink-soft">
          Questions about selling, a show or anything else are always welcome. We reply{" "}
          {siteConfig.contact.responseTime}.
        </p>

        {instagram ? (
          // The whole Instagram card is the link: one big target that names the profile it opens.
          <a
            href={instagram.href}
            rel="noopener noreferrer"
            target="_blank"
            className="group mt-6 flex items-center gap-3 rounded-2xl border-2 border-pine bg-foam p-3 transition-colors hover:bg-butter sm:gap-4 sm:p-4"
          >
            <span
              aria-hidden="true"
              className="flex size-12 shrink-0 -rotate-6 items-center justify-center rounded-2xl border-[length:var(--outline-width)] border-pine bg-butter shadow-sticker-sm transition-transform group-hover:rotate-3 motion-reduce:transition-none sm:size-14"
            >
              <InstagramLogoIcon weight="duotone" className="size-7 text-teal-deep sm:size-8" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg leading-tight font-bold">{siteConfig.name} on Instagram</span>
              {handle ? <span className="block text-[0.95rem] break-words text-ink-soft">{handle}</span> : null}
            </span>
            <ArrowSquareOutIcon
              aria-hidden="true"
              weight="bold"
              className="hidden size-5 shrink-0 text-teal-deep sm:block"
            />
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        ) : null}

        <p className="mt-5">
          <Link className={capClass({ tone: "lagoon" })} href="/contact">
            Use the contact form
          </Link>
        </p>

        <p className="mt-5 flex items-start gap-2">
          <EnvelopeSimpleIcon aria-hidden="true" weight="duotone" className="mt-0.5 size-6 shrink-0 text-teal-deep" />
          <span>
            Or email{" "}
            <a className="link [overflow-wrap:anywhere]" href={`mailto:${siteConfig.contact.email}`}>
              {siteConfig.contact.email}
            </a>
          </span>
        </p>

        {others.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-x-6">
            {others.map((profile) => (
              <li key={profile.key}>
                <a
                  className="link inline-flex min-h-11 items-center"
                  href={profile.href}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {profile.label}
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </PhotoBand>
    </div>
  );
}
