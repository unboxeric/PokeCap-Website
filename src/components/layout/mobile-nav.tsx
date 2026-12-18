"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { InstagramLogoIcon, ListIcon, XIcon } from "@phosphor-icons/react";
import { siteConfig } from "@/config/site";
import { Logo } from "@/components/brand/logo";
import { useScrollLock } from "@/components/providers/smooth-scroll";
import { capClass } from "@/components/ui/button";
import { NavLinks, NavLinksStatic } from "./nav-links";

const secondary = [
  { href: "/faq", label: "Questions" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

/** Full-height menu sheet for small screens. Focus is trapped and returned by Radix Dialog. */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  useScrollLock(open);
  const listClass = "flex flex-col gap-1 text-xl";

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Open menu"
          className={capClass({ tone: "paper", size: "sm", iconOnly: true }, "lg:hidden")}
        >
          <ListIcon size={24} weight="bold" aria-hidden="true" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        {/* A plain tint, not glass: no blur on full-screen layers. */}
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/35 data-[state=closed]:opacity-0 data-[state=open]:opacity-100 motion-safe:transition-opacity" />
        {/*
          The sheet is a frosted glass pane. The pane itself does not scroll (its glass layer would
          scroll away with the links); the inner panel does, so a long menu at large zoom still works.
        */}
        <Dialog.Content className="glass glass-panel glass-strong fixed inset-y-0 right-0 z-50 flex w-[min(22rem,88vw)] flex-col overflow-hidden border-l-[3px] border-pine text-ink shadow-[-8px_0_0_0_rgb(18_59_59/0.12)] data-[state=closed]:translate-x-full data-[state=open]:translate-x-0 motion-safe:transition-transform motion-safe:duration-300">
          <div data-lenis-prevent className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-5">
            <div className="flex items-center justify-between gap-4">
              <Dialog.Title className="visually-hidden">Menu</Dialog.Title>
              <Dialog.Description className="visually-hidden">Site navigation</Dialog.Description>
              <Link href="/" onClick={close} aria-label="PokeCap home">
                <Logo width={132} />
              </Link>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close menu"
                  className={capClass({ tone: "paper", size: "sm", iconOnly: true })}
                >
                  <XIcon size={22} weight="bold" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>

            <nav aria-label="Main">
              <Suspense fallback={<NavLinksStatic items={siteConfig.nav.primary} className={listClass} />}>
                <NavLinks items={siteConfig.nav.primary} className={listClass} onNavigate={close} />
              </Suspense>
            </nav>

            {/* Instagram gets a button of its own right under the main links: on a phone the header has no room
                for its Instagram icon. The words may wrap on the narrowest screens rather than spill out, and
                shrink-0 keeps the button whole on a short screen (the panel scrolls instead). */}
            {siteConfig.social.instagram ? (
              <a
                href={siteConfig.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className={capClass({ tone: "lagoon" }, "shrink-0 self-start whitespace-normal")}
              >
                <InstagramLogoIcon size={20} weight="bold" aria-hidden="true" className="shrink-0" />
                Follow us on Instagram
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            ) : null}

            <nav aria-label="More" className="border-t-2 border-pine/30 pt-5">
              <ul className="flex flex-col gap-1">
                {secondary.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={close}
                      className="flex min-h-11 items-center rounded-full px-3 py-2 font-semibold hover:bg-white/70"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
