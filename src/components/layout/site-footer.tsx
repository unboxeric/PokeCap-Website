import Link from "next/link";
import { cacheLife } from "next/cache";
import { siteConfig } from "@/config/site";
import { ArrowUpIcon } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/brand/logo";

const socialLabels: Record<keyof typeof siteConfig.social, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  whatnot: "Whatnot",
};

/** Cached so the static shell does not depend on the clock; refreshes daily. */
async function copyrightYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

/**
 * Site footer. Its top edge is cut like the crimp of a sealed booster pack,
 * and its background carries a faint card-back pattern of little bottle caps
 * (`.card-back-pattern` in globals.css). A fan of three card backs peeks over
 * the top on wide screens; all of that art is decoration only.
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
      <footer className="crimp-top card-back-pattern relative bg-ink text-paper">
        <div className="shell relative grid gap-10 pt-12 pb-10 md:grid-cols-[1.3fr_2fr]">
          <div className="max-w-sm">
            <Logo width={170} />
            <p className="mt-4 text-[1.02rem] leading-relaxed text-white/85">{siteConfig.description}</p>
            <p className="mt-4">
              <a className="link decoration-aqua hover:decoration-white" href={`mailto:${siteConfig.contact.email}`}>
                {siteConfig.contact.email}
              </a>
            </p>
            {socials.length > 0 ? (
              <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                {socials.map((key) => (
                  <li key={key}>
                    <a
                      className="link decoration-aqua hover:decoration-white"
                      href={siteConfig.social[key]}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {socialLabels[key]}
                      <span className="visually-hidden"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
            {siteConfig.nav.footer.map((group) => (
              <nav key={group.heading} aria-label={group.heading}>
                <h2 className="font-display text-lg font-semibold text-aqua">{group.heading}</h2>
                <ul className="mt-3 flex flex-col gap-0 sm:gap-2">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="footer-link inline-flex min-h-11 items-center text-white/90 underline-offset-4 hover:text-white hover:underline sm:min-h-0 sm:py-0.5"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="border-t border-white/15">
          <div className="shell relative flex flex-col gap-4 py-6 text-sm text-white/75 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="flex flex-col gap-3">
              <p className="max-w-[80ch]">{siteConfig.legalNotice}</p>
              {/* The same period as siteConfig.legal.submissionRetention; /privacy#retention explains it. */}
              <p className="max-w-[80ch] text-[0.85rem] text-white/75">
                We keep what you send us for up to two years after we last hear from you. See the{" "}
                <Link href="/privacy#retention" className="link decoration-aqua hover:decoration-white">
                  privacy policy
                </Link>
                .
              </p>
              <p>
                © {year} {siteConfig.legalName}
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
