import Link from "next/link";
import { cacheLife } from "next/cache";
import { siteConfig } from "@/config/site";
import { Logo } from "@/components/brand/logo";
import { NewsletterForm } from "@/components/forms/newsletter-form";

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

/** Site footer. Its top edge is cut like the crimp of a sealed booster pack. */
export async function SiteFooter() {
  const year = await copyrightYear();
  const socials = (Object.keys(siteConfig.social) as (keyof typeof siteConfig.social)[]).filter(
    (key) => siteConfig.social[key],
  );

  return (
    <footer className="bg-ink text-paper crimp-top mt-24">
      <div className="shell grid gap-10 pt-12 pb-10 md:grid-cols-[1.3fr_2fr]">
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
          <section aria-labelledby="footer-newsletter-heading" className="mt-8">
            <h2 id="footer-newsletter-heading" className="font-display text-aqua text-lg font-semibold">
              PokeCap news by email
            </h2>
            <NewsletterForm source="footer" tone="dark" className="mt-3" />
          </section>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {siteConfig.nav.footer.map((group) => (
            <nav key={group.heading} aria-label={group.heading}>
              <h2 className="font-display text-aqua text-lg font-semibold">{group.heading}</h2>
              <ul className="mt-3 flex flex-col gap-2">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-white/90 underline-offset-4 hover:text-white hover:underline">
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
        <div className="shell flex flex-col gap-3 py-6 text-sm text-white/75">
          <p className="max-w-[80ch]">{siteConfig.legalNotice}</p>
          <p>
            © {year} {siteConfig.legalName}
          </p>
        </div>
      </div>
    </footer>
  );
}
