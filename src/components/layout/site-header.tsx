import { Suspense } from "react";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { Logo } from "@/components/brand/logo";
import { ButtonLink } from "@/components/ui/button";
import { MobileNav } from "./mobile-nav";
import { NavLinks, NavLinksStatic } from "./nav-links";

/** Sticky site header: a floating Liquid Glass bar with the logo, main nav and the thing most visitors come to do. */
export function SiteHeader() {
  const listClass = "flex items-center gap-1";
  return (
    <header className="sticky top-0 z-40 pt-3">
      <div className="shell">
        <div className="sticker glass text-ink flex h-[3.75rem] items-center justify-between gap-2 rounded-full pr-2.5 pl-4 [--glass-tint:rgb(255_255_255/0.66)] sm:gap-3 sm:pl-5">
          <Link href="/" aria-label="PokeCap home" className="shrink-0 rounded-full">
            <Logo width={124} priority />
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <Suspense fallback={<NavLinksStatic items={siteConfig.nav.primary} className={listClass} />}>
              <NavLinks items={siteConfig.nav.primary} className={listClass} />
            </Suspense>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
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
  );
}
