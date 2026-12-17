import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-metadata";
import Link from "next/link";
import {
  ArrowRightIcon,
  CalendarDotsIcon,
  CardsThreeIcon,
  ClockIcon,
  EnvelopeSimpleIcon,
  MapPinIcon,
  StorefrontIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/dist/ssr";
import { PuffText } from "@/components/brand/puff-text";
import { ContactForm } from "@/components/forms/contact-form";
import { ActionDivider, MailboxArt } from "@/components/motion/action-sticker-art";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { glassClass } from "@/components/ui/glass";
import { siteConfig } from "@/config/site";
import { socialProfiles } from "@/content/facts";
import { serverFeatures } from "@/lib/env.server";
import { FULL_WIDTH_PHOTO_SIZES, PagePhoto } from "@/components/guides/figures/guide-photo";

const { email, responseTime } = siteConfig.contact;

export const metadata: Metadata = pageMetadata({
  title: "Contact us",
  description:
    "Email or message Ottawa-based PokeCap about selling your cards, buying in person, arranging a meetup or an upcoming show.",
  path: "/contact",
});

/** "as soon as we can" -> "As soon as we can", for use on its own line. */
function sentenceCase(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The two things most visitors are really after. Each has its own page, which beats waiting for a reply. */
const shortcuts = [
  {
    href: "/sell",
    Icon: CardsThreeIcon,
    title: "Have cards to sell?",
    badge: "bg-aqua",
    detail: "The sell form asks for what we need to make you an offer.",
  },
  {
    href: "/schedule",
    Icon: CalendarDotsIcon,
    title: "Looking for us in person?",
    badge: "bg-butter",
    detail: "The vending schedule lists the shows where we have a table next.",
  },
  {
    href: "/buy",
    Icon: StorefrontIcon,
    title: "Want to buy cards?",
    badge: "bg-bluebell",
    detail: "We sell in person at shows and meetups. Here is how it works.",
  },
] as const;

/** Pages that answer common questions, so people can skip the wait for a reply. */
const helpLinks = [
  {
    href: "/faq",
    label: "Common questions",
    detail: "Answers to the things people ask us most.",
  },
  {
    href: "/condition-guide",
    label: "Condition guide",
    detail: "The words we use for the state a card is in.",
  },
  {
    href: "/about",
    label: "About PokeCap",
    detail: "Who we are and what we do.",
  },
] as const;

export default function ContactPage() {
  // Only the profiles the owner has filled in under `social` in src/config/site.ts; none yet means no row at all.
  const socials = socialProfiles();

  return (
    <div className="shell pt-10 pb-6 sm:pt-14">
      <Breadcrumbs trail={[{ label: "Contact", path: "/contact" }]} className="mb-4 sm:mb-6" />
      {/* The page's surfaces are Liquid Glass; each .glass-stage paints soft colour behind its group so the glass reads. */}
      <header className="glass-stage grid grid-cols-1 items-center gap-x-10 gap-y-6 md:grid-cols-[minmax(0,1fr)_auto]">
        <div className={`min-w-0 p-5 sm:p-8 ${glassClass("panel")}`}>
          <PuffText as="h1" text="Get in touch" animate className="display-lg" />
          <p className="lede mt-5">
            Ask us about selling your cards, buying from us, a show we are vending at or a meetup in{" "}
            {siteConfig.location.city}. We reply {responseTime}.
          </p>
        </div>
        <MailboxArt className="mx-auto w-28 sm:w-44 md:w-52" />
      </header>

      <section aria-labelledby="contact-shortcuts-heading" className="mt-10">
        <h2 id="contact-shortcuts-heading" className="visually-hidden">
          Quicker ways to get what you need
        </h2>
        <ul className="glass-stage glass-stage-warm grid grid-cols-1 gap-4 md:grid-cols-3">
          {shortcuts.map(({ href, Icon, title, detail, badge }) => (
            <li key={href} className="flex">
              {/* The whole card is one link, so it is one big target and one stop for the Tab key. */}
              <Link
                href={href}
                className={`group flex w-full items-center gap-4 p-4 no-underline sm:p-5 ${glassClass("tile")}`}
              >
                <span
                  aria-hidden="true"
                  className={`grid size-14 shrink-0 place-items-center rounded-full border-[length:var(--outline-width)] border-pine ${badge} glass-tile-badge`}
                >
                  <Icon weight="duotone" className="size-8 text-ink" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="display-sm block">{title}</span>
                  <span className="mt-1 block text-ink-soft">{detail}</span>
                </span>
                <ArrowRightIcon
                  aria-hidden="true"
                  weight="bold"
                  className="size-5 shrink-0 text-ink transition-transform duration-150 group-hover:translate-x-1"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <PagePhoto page="contact" priority sizes={FULL_WIDTH_PHOTO_SIZES} className="mt-12" />

      <ActionDivider className="mt-12" />

      <div className="glass-stage glass-stage-cool mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-10">
        <section aria-labelledby="contact-form-heading" className={`p-5 sm:p-8 ${glassClass("panel")}`}>
          <h2 id="contact-form-heading" className="display-md mb-5">
            Send us a message
          </h2>
          <ContactForm connected={serverFeatures.supabaseAdmin} />
        </section>

        <aside aria-label="Contact details and quick answers" className="flex flex-col gap-8">
          <section aria-labelledby="contact-details-heading" className={`p-6 ${glassClass("panel")} sticker-cocoa`}>
            <h2 id="contact-details-heading" className="display-sm">
              Contact details
            </h2>
            {/* Each pair sits in one plain <div>, the only wrapper a <dl> allows. pl-9 lines the answer up under the label. */}
            <dl className="mt-4 flex flex-col gap-4">
              <div>
                <dt className="flex items-center gap-3 font-bold">
                  <EnvelopeSimpleIcon aria-hidden="true" weight="duotone" className="size-6 shrink-0 text-teal-deep" />
                  Email
                </dt>
                <dd className="pl-9">
                  <a
                    className="link inline-flex min-h-11 items-center [overflow-wrap:anywhere]"
                    href={`mailto:${email}`}
                  >
                    {email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-3 font-bold">
                  <ClockIcon aria-hidden="true" weight="duotone" className="size-6 shrink-0 text-teal-deep" />
                  When we reply
                </dt>
                <dd className="pl-9">{sentenceCase(responseTime)}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-3 font-bold">
                  <MapPinIcon aria-hidden="true" weight="duotone" className="size-6 shrink-0 text-teal-deep" />
                  Where we are
                </dt>
                <dd className="pl-9">
                  {siteConfig.location.city}, {siteConfig.location.region}. There is no shop to visit; we meet at shows
                  and arranged meetups.
                </dd>
              </div>
              {socials.length > 0 ? (
                <div>
                  <dt className="flex items-center gap-3 font-bold">
                    <UsersThreeIcon aria-hidden="true" weight="duotone" className="size-6 shrink-0 text-teal-deep" />
                    Find us elsewhere
                  </dt>
                  <dd className="pl-9">
                    <ul className="flex flex-wrap gap-x-5">
                      {socials.map((profile) => (
                        <li key={profile.key}>
                          <a
                            className="link inline-flex min-h-11 items-center"
                            href={profile.href}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {profile.label}
                            <span className="visually-hidden"> (opens in a new tab)</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section aria-labelledby="contact-help-heading" className={`p-6 ${glassClass("panel")}`}>
            <h2 id="contact-help-heading" className="display-sm">
              It might already be answered
            </h2>
            {/* Each link is a full 44px tall, so it is easy to hit with a thumb. */}
            <ul className="mt-2 flex flex-col gap-2">
              {helpLinks.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="link inline-flex min-h-11 items-center">
                    {item.label}
                  </Link>
                  <p className="text-[0.95rem] text-ink-soft">{item.detail}</p>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
