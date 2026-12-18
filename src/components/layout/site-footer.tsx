import Link from "next/link";
import { cacheLife } from "next/cache";
import { siteConfig } from "@/config/site";
import { facts } from "@/content/facts";
import { ArrowUpIcon, InstagramLogoIcon } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/brand/logo";
import { PrivacyChoicesButton } from "@/components/consent/privacy-choices-button";
import { Glass } from "@/components/ui/glass";

const socialLabels: Record<keyof typeof siteConfig.social, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  whatnot: "Whatnot",
};

/**
 * The footer panels are a little clearer than other frosted glass, so the glows show.
 * Over the darkest spot (the bare ink band) this tint still keeps ink text above 6:1.
 * `footer-panel` (globals.css) swaps the live backdrop blur for the same tint over the
 * footer's still background, which already looks blurred: see the note there.
 */
const footerPanel = "footer-panel [--glass-tint:rgb(255_255_255/0.72)]";

/** Cached so the static shell does not depend on the clock; refreshes daily. */
async function copyrightYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

/**
 * Site footer. Its top edge is cut like the crimp of a sealed booster pack
 * (`.footer-crimp`), and its background carries a faint card-back pattern of little bottle caps
 * (`.card-back-pattern` in globals.css) and a few soft glows of colour
 * (`.footer-glow`). The brand blurb and the link groups sit on two frosted
 * Liquid Glass panels over those glows, so their text is ink, not white.
 * A fan of three card backs peeks over the top on wide screens; all of that
 * art is decoration only.
 */
export async function SiteFooter() {
  const year = await copyrightYear();
  const socials = (Object.keys(siteConfig.social) as (keyof typeof siteConfig.social)[]).filter(
    (key) => siteConfig.social[key],
  );

  return (
    <>
      {/* Holds the card fan just above the crimp; the footer, painted after it, tucks the cards' feet away. */}
      <div className="relative mt-24 h-0">
        <FooterCardFan />
      </div>
      <footer className="footer-crimp card-back-pattern relative bg-ink text-paper">
        <div className="relative">
          {/* Soft colour for the glass panels to show, kept above the legal lines; decoration only. */}
          <div aria-hidden="true" className="footer-glow pointer-events-none absolute inset-0" />
          <div className="shell relative grid gap-6 pt-12 pb-10 md:grid-cols-[1.1fr_2fr] md:gap-8">
            <Glass variant="panel" strong className={`self-start p-5 sm:p-6 ${footerPanel}`}>
              <Logo width={170} />
              <p className="mt-4 text-[1.02rem] leading-relaxed">{siteConfig.description}</p>
              <p className="mt-4">
                {/* A 44px tall target, like the social links below it. */}
                <a
                  className="link inline-flex min-h-11 items-center [overflow-wrap:anywhere]"
                  href={`mailto:${siteConfig.contact.email}`}
                >
                  {siteConfig.contact.email}
                </a>
              </p>
              {socials.length > 0 ? (
                <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                  {socials.map((key) => (
                    <li key={key}>
                      <a
                        className="link inline-flex min-h-11 items-center"
                        href={siteConfig.social[key]}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {key === "instagram" ? (
                          <InstagramLogoIcon size={20} weight="bold" aria-hidden="true" className="mr-1.5" />
                        ) : null}
                        {socialLabels[key]}
                        <span className="visually-hidden"> (opens in a new tab)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </Glass>

            <Glass
              variant="panel"
              strong
              className={`grid grid-cols-2 gap-x-6 gap-y-8 p-5 sm:p-6 lg:grid-cols-4 ${footerPanel}`}
            >
              {siteConfig.nav.footer.map((group) => (
                <nav key={group.heading} aria-label={group.heading}>
                  <h2 className="font-display text-lg font-semibold">{group.heading}</h2>
                  {/* Every link keeps a 44px tall target at every width, so the list needs no extra gap. */}
                  <ul className="mt-3 flex flex-col">
                    {group.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          className="footer-link inline-flex min-h-11 items-center decoration-lagoon decoration-2 underline-offset-4 hover:underline"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </Glass>
          </div>
        </div>

        <div className="relative border-t border-white/15">
          <div className="shell relative flex flex-col gap-4 py-6 text-sm text-white/75 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="flex flex-col gap-3">
              <p className="max-w-[80ch]">{siteConfig.legalNotice}</p>
              {/* The period comes from siteConfig.legal.submissionRetention, in the same words as
                  /privacy#retention, so the two never disagree. Left out while no period is set. */}
              {facts.submissionRetention ? (
                <p className="max-w-[80ch] text-[0.85rem] text-white/75">
                  We keep what you send us for {facts.submissionRetention}. See the{" "}
                  <Link href="/privacy#retention" className="link decoration-aqua hover:decoration-white">
                    privacy policy
                  </Link>
                  .
                </p>
              ) : null}
              <p className="flex flex-wrap items-center gap-x-4">
                <span>
                  © {year} {siteConfig.legalName}
                </span>
                <Link href="/credits" className="link inline-flex min-h-11 items-center decoration-aqua hover:decoration-white">
                  Photo credits
                </Link>
                {/* Reopens the analytics banner, as the banner and the privacy policy promise.
                    It shows nothing while analytics (PostHog) is not switched on. */}
                <PrivacyChoicesButton className="link decoration-aqua hover:decoration-white" />
              </p>
            </div>
            {/* Back to the skip-link target at the top of the page: a plain jump, no script. */}
            <a
              href="#main"
              className="back-to-top inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full border-[length:var(--outline-width)] border-pine bg-aqua px-4 font-display text-[0.98rem] font-semibold text-ink sm:self-auto"
            >
              <ArrowUpIcon aria-hidden="true" weight="bold" className="back-to-top-arrow size-4" />
              Back to top
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}

/** Three card backs fanned over the crimp, like the top of a binder page. Wide screens only; decoration. */
function FooterCardFan() {
  return (
    <div
      aria-hidden="true"
      className="footer-fan pointer-events-none absolute right-[6%] -bottom-8 hidden h-28 w-48 lg:block"
    >
      {[-14, 0, 14].map((angle, index) => (
        <span
          key={angle}
          className="footer-fan-card card-back-face absolute bottom-0 left-1/2 aspect-[63/88] w-16 origin-bottom rounded-[0.55rem] border-[length:var(--outline-width)] border-pine shadow-sticker-sm"
          style={{ transform: `translateX(-50%) rotate(${angle}deg) translateX(${(index - 1) * 14}px)` }}
        />
      ))}
    </div>
  );
}
