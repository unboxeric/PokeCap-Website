import { Suspense } from "react";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { Logo } from "@/components/brand/logo";
import { InstagramLogoIcon } from "@phosphor-icons/react/dist/ssr";
import { ButtonLink } from "@/components/ui/button";
import { HeaderScrollWatch } from "@/components/motion/header-scroll-watch";
import { MobileNav } from "./mobile-nav";
import { NavLinks, NavLinksStatic } from "./nav-links";

/**
 * Sticky site header: a floating Liquid Glass bar (with the panel highlight) with the logo, main nav and
 * the thing most visitors come to do. Once the page scrolls, the bar floats a
 * little higher with a deeper shadow (see `.site-header` in globals.css).
 */
export function SiteHeader() {
  const listClass = "flex items-center gap-1";
  return (
    <>
      <HeaderScrollWatch targetId="site-header" />
      <header id="site-header" className="site-header sticky top-0 z-40 pt-3">
        <div className="shell">
          <div className="site-header-bar sticker glass glass-panel flex h-[3.75rem] items-center justify-between gap-2 rounded-full pr-2.5 pl-4 text-ink [--glass-tint:rgb(255_255_255/0.66)] sm:gap-3 sm:pl-5">
            <Link href="/" aria-label="PokeCap home" className="site-header-logo shrink-0 rounded-full">
              {/* Eager, not priority: it is small, and the page's main photo should get the bandwidth first. */}
              <Logo width={124} eager topGlare={false} />
            </Link>

            <nav aria-label="Main" className="hidden lg:block">
              <Suspense fallback={<NavLinksStatic items={siteConfig.nav.primary} className={listClass} />}>
                <NavLinks items={siteConfig.nav.primary} className={listClass} />
              </Suspense>
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {siteConfig.social.instagram ? (
                <a
                  href={siteConfig.social.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="PokeCap on Instagram (opens in a new tab)"
                  className="hidden size-11 items-center justify-center rounded-full border-2 border-pine/25 text-ink transition-colors hover:bg-paper/70 sm:inline-flex"
                >
                  <InstagramLogoIcon size={22} weight="bold" aria-hidden="true" />
                </a>
              ) : null}
              {/* On the narrowest phones this shortcut lives in the menu instead, so the bar fits. */}
              <ButtonLink
                href="/sell"
                tone="caramel"
                size="sm"
                className="hidden min-[380px]:inline-flex lg:hidden xl:inline-flex"
              >
                Sell cards
              </ButtonLink>
              <MobileNav />
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
