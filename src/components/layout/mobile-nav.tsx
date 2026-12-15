"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { ListIcon, XIcon } from "@phosphor-icons/react";
import { siteConfig } from "@/config/site";
import { Logo } from "@/components/brand/logo";
import { useScrollLock } from "@/components/providers/smooth-scroll";
import { capClass } from "@/components/ui/button";
import { NavLinks, NavLinksStatic } from "./nav-links";

const secondary = [
  { href: "/about", label: "About us" },
  { href: "/faq", label: "Questions" },
  { href: "/contact", label: "Contact" },
  { href: "/account", label: "Your account" },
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
        <Dialog.Overlay className="bg-ink/45 fixed inset-0 z-50 backdrop-blur-[2px] data-[state=closed]:opacity-0 data-[state=open]:opacity-100 motion-safe:transition-opacity" />
        <Dialog.Content
          data-lenis-prevent
          className="bg-mist border-pine fixed inset-y-0 right-0 z-50 flex w-[min(22rem,88vw)] flex-col gap-6 overflow-y-auto border-l-[3px] p-5 shadow-[-8px_0_0_0_rgb(18_59_59/0.12)] motion-safe:transition-transform motion-safe:duration-300 data-[state=closed]:translate-x-full data-[state=open]:translate-x-0"
        >
          <div className="flex items-center justify-between gap-4">
            <Dialog.Title className="visually-hidden">Menu</Dialog.Title>
            <Dialog.Description className="visually-hidden">Site navigation</Dialog.Description>
            <Link href="/" onClick={close} aria-label="PokeCap home">
              <Logo width={132} />
            </Link>
            <Dialog.Close asChild>
              <button type="button" aria-label="Close menu" className={capClass({ tone: "paper", size: "sm", iconOnly: true })}>
                <XIcon size={22} weight="bold" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <nav aria-label="Main">
            <Suspense fallback={<NavLinksStatic items={siteConfig.nav.primary} className={listClass} />}>
              <NavLinks items={siteConfig.nav.primary} className={listClass} onNavigate={close} />
            </Suspense>
          </nav>

          <nav aria-label="More" className="border-pine/30 border-t-2 pt-5">
            <ul className="flex flex-col gap-1">
              {secondary.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} onClick={close} className="block rounded-full px-3 py-2 font-semibold hover:bg-white/70">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
