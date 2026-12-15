import type { Metadata } from "next";
import Link from "next/link";
import { CardsThreeIcon, MedalIcon, PackageIcon, SquaresFourIcon } from "@phosphor-icons/react/dist/ssr";
import { PuffText } from "@/components/brand/puff-text";
import { SellForm } from "@/components/forms/sell-form";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { serverFeatures } from "@/lib/env.server";

export const metadata: Metadata = {
  title: "Sell your cards",
  description: `Sell Pokémon singles, sealed product, graded slabs or a whole collection to ${siteConfig.name}. Tell us what you have and we reply by email.`,
  alternates: { canonical: "/sell" },
};

/**
 * The steps follow the stages a request really moves through in the admin
 * area (new, reviewing, offer sent, accepted or declined, completed).
 *
 * TODO(owner): this page makes no promises about prices, how fast an offer
 * arrives, who pays for postage or how payouts are sent, because none of that
 * is in src/config/site.ts yet. Add those facts there and they can be said here.
 */
const steps = [
  {
    title: "Tell us what you have",
    body: "Fill in the form below. A rough count, a short description and a link to a few photos are plenty to start with.",
  },
  {
    title: "We take a look",
    body: "We go through your request. If we need to know more, we email you to ask for details or extra photos.",
  },
  {
    title: "We email you an offer",
    body: "If your cards are a fit for the shop, we send you an offer. If they are not, we tell you that too.",
  },
  {
    title: "You decide",
    body: "Say yes and we agree with you how the cards get to us and how you are paid. Say no and that is the end of it.",
  },
] as const;

/** The same groups the shop itself is organised in, plus whole collections. */
const buying = [
  {
    Icon: CardsThreeIcon,
    title: "Single cards",
    body: "Individual cards, whether they live loose, in sleeves or in a binder.",
  },
  {
    Icon: PackageIcon,
    title: "Sealed product",
    body: "Boxes, packs and other items that are still factory sealed.",
  },
  {
    Icon: MedalIcon,
    title: "Graded slabs",
    body: "Cards already graded and sealed in a case by a grading company.",
  },
  {
    Icon: SquaresFourIcon,
    title: "Whole collections",
    body: "Binders, boxes and mixed lots. You do not need to list every card.",
  },
] as const;

const photoTips = [
  "Lay the cards on a plain surface in good, even light. Daylight near a window works well.",
  "Photograph the front and the back of the cards you think are worth the most.",
  "For a big collection, a few shots of open binder pages or boxes give us the picture.",
  "Put the photos in a shared album or folder, let anyone with the link view it, and paste that link into the form.",
] as const;

export default function SellPage() {
  return (
    <div className="shell pt-10 pb-6 sm:pt-14">
      <header>
        <PuffText as="h1" text="Sell us your cards" animate className="display-lg" />
        <p className="lede mt-5">
          Clearing out a binder, or parting with one special card? Tell us what you have. If it is a fit for the shop,
          we email you an offer and you decide what happens next.
        </p>
        <p className="mt-6">
          <ButtonLink href="#sell-form" tone="lagoon" size="lg">
            Start your request
          </ButtonLink>
        </p>
      </header>

      <section aria-labelledby="sell-steps-heading" className="mt-16">
        <h2 id="sell-steps-heading" className="display-md">
          How selling to us works
        </h2>
        {/* role="list" keeps the list announced as a list in Safari once the default numbers are styled away. */}
        <ol role="list" className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step.title} className="sticker flex flex-col p-5">
              <span
                aria-hidden="true"
                className="flex size-11 items-center justify-center rounded-full border-[length:var(--outline-width)] border-pine bg-aqua font-display text-xl font-bold"
              >
                {index + 1}
              </span>
              <h3 className="display-sm mt-4">
                <span className="visually-hidden">Step {index + 1}: </span>
                {step.title}
              </h3>
              <p className="mt-2 text-ink-soft">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="sell-buying-heading" className="mt-16">
        <h2 id="sell-buying-heading" className="display-md">
          What we buy
        </h2>
        <p className="prose-measure mt-3">
          We buy the same kinds of things we sell. Not sure whether yours counts? Send the request anyway and we will
          tell you.
        </p>
        <ul className="mt-6 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {buying.map(({ Icon, title, body }) => (
            <li key={title} className="flex gap-3">
              <Icon aria-hidden="true" weight="duotone" className="mt-0.5 size-8 shrink-0 text-teal-deep" />
              <div className="min-w-0">
                <h3 className="display-sm">{title}</h3>
                <p className="mt-1 text-ink-soft">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-16 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-10">
        <section id="sell-form" aria-labelledby="sell-form-heading" className="sticker scroll-mt-28 p-5 sm:p-8">
          <h2 id="sell-form-heading" className="display-md mb-5">
            Tell us about your cards
          </h2>
          <SellForm connected={serverFeatures.supabaseAdmin} />
        </section>

        <aside aria-label="Tips and help" className="flex flex-col gap-8">
          <section aria-labelledby="sell-photos-heading" className="sticker sticker-cocoa bg-cream p-6">
            <h2 id="sell-photos-heading" className="display-sm">
              Photos that help us
            </h2>
            <p className="mt-2 text-[0.95rem] text-ink-soft">
              Photos are optional, but they make it much easier to give you a fair answer.
            </p>
            <ul className="mt-4 flex list-disc flex-col gap-2 pl-5">
              {photoTips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="sell-questions-heading" className="sticker bg-foam p-6">
            <h2 id="sell-questions-heading" className="display-sm">
              Questions before you start?
            </h2>
            <p className="mt-2">
              <Link href="/contact" className="link inline-block py-1">
                Send us a message
              </Link>{" "}
              or email{" "}
              <a
                className="link inline-block py-1 [overflow-wrap:anywhere]"
                href={`mailto:${siteConfig.contact.email}`}
              >
                {siteConfig.contact.email}
              </a>
              .
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
