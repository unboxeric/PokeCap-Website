import { Suspense } from "react";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { Logo } from "@/components/brand/logo";
import { CartButton } from "@/components/cart/cart-button";
import { AccountButton } from "./account-button";
import { MobileNav } from "./mobile-nav";
import { NavLinks, NavLinksStatic } from "./nav-links";

/** Sticky site header: a floating sticker bar with the logo, main nav, account and cart. */
export function SiteHeader() {
  const listClass = "flex items-center gap-1";
  return (
    <header className="sticky top-0 z-40 pt-3">
      <div className="shell">
        <div className="sticker flex h-[3.75rem] items-center justify-between gap-2 rounded-full bg-white/85 pr-2.5 pl-4 backdrop-blur-md sm:gap-3 sm:pl-5">
          <Link href="/" aria-label="PokeCap home" className="shrink-0 rounded-full">
            <Logo width={124} priority />
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <Suspense fallback={<NavLinksStatic items={siteConfig.nav.primary} className={listClass} />}>
              <NavLinks items={siteConfig.nav.primary} className={listClass} />
            </Suspense>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* On the narrowest phones the account link lives in the menu instead, so the bar fits. */}
            <div className="hidden min-[380px]:block">
              <AccountButton />
            </div>
            <CartButton />
            <MobileNav />
          </div>
        </div>
      </div>
    </header>
  );
}
