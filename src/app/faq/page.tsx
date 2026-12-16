import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  HandCoinsIcon,
  LockKeyIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  QuestionIcon,
} from "@phosphor-icons/react/dist/ssr";
import { CapBadge } from "@/components/motion/cap-badge";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { ContentPage, ContentSection, type RelatedLink } from "@/components/content/content-page";
import { FaqAccordion, type FaqAccordionGroup } from "@/components/content/faq-accordion";
import { JsonLd } from "@/components/content/json-ld";
import { Prose } from "@/components/content/prose";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { GuideCardRow } from "@/components/guides/figures/guide-card-row";
import { GuidePhoto } from "@/components/guides/figures/guide-photo";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { faqGroups, faqJsonLd } from "@/content/faq";

export const metadata: Metadata = pageMetadata({
  title: "Selling Pokémon cards: questions and answers",
  description:
    "Answers about selling Pokémon cards to PokeCap in Ottawa: how offers work, condition, photos, graded cards, meeting in person and your details.",
  path: "/faq",
});

/** A little bottle cap sticker beside each group's heading, so the groups are easy to tell apart at a glance. */
const groupIcons: Record<string, ReactNode> = {
  selling: (
    <CapBadge size="sm" tone="caramel" tilt={-10}>
      <HandCoinsIcon weight="duotone" />
    </CapBadge>
  ),
  describing: (
    <CapBadge size="sm" tone="aqua" tilt={8}>
      <MagnifyingGlassIcon weight="duotone" />
    </CapBadge>
  ),
  shows: (
    <CapBadge size="sm" tone="butter" tilt={-6}>
      <MapPinIcon weight="duotone" />
    </CapBadge>
  ),
  website: (
    <CapBadge size="sm" tone="leaf" tilt={10}>
      <LockKeyIcon weight="duotone" />
    </CapBadge>
  ),
};

/** The answers are turned into HTML here, on the server, and handed to the accordion ready to show. */
const groups: readonly FaqAccordionGroup[] = faqGroups.map((group) => ({
  id: group.id,
  title: group.title,
  icon: groupIcons[group.id],
  items: group.items.map((item) => ({
    id: item.id,
    question: item.question,
    answer: <Prose blocks={item.answer} />,
  })),
}));

const related: readonly RelatedLink[] = [
  { href: "/sell", label: "Sell us your cards", detail: "Tell us what you have and we will reply by email." },
  {
    href: "/condition-guide",
    label: "Condition guide",
    detail: "How to check your cards and describe their condition.",
  },
  { href: "/buy", label: "Buy from us", detail: "How to buy cards from us in person, at a show or a meetup." },
];

export default function FaqPage() {
  return (
    <ContentPage
      title="Questions and answers"
      badge={
        <CapBadge tone="aqua" tilt={10}>
          <QuestionIcon weight="bold" />
        </CapBadge>
      }
      lede={`The things people ask before they sell cards to us, or before they meet us at a show or a meetup in ${siteConfig.location.city}. Pick a question to see its answer.`}
      toc={faqGroups.map(({ id, title }) => ({ id, title }))}
      related={related}
      breadcrumbs={<Breadcrumbs trail={[{ label: "Questions", path: "/faq" }]} />}
    >
      <GuideCardRow
        ids={["umbreon-vmax-evolving-skies", "dragonite-promo-wizards", "latias-ex-chinese-paradise-dragona", "regice-gold-star"]}
        label="Examples of cards people ask us about"
        caption="Real cards, shown as examples of the cards people send us questions about. They are not for sale here."
      />

      <FaqAccordion groups={groups} />

      <GuidePhoto
        photo="fern-stream"
        position="50% 60%"
        caption="A scenery photo, not our table or our shop."
      />

      <ContentSection id="more-help" title="Still have a question?">
        <p>
          Send us a message and we will reply {siteConfig.contact.responseTime}. You can also email{" "}
          <a className="link [overflow-wrap:anywhere]" href={`mailto:${siteConfig.contact.email}`}>
            {siteConfig.contact.email}
          </a>
          .
        </p>
        <p>
          <ButtonLink href="/contact" tone="lagoon">
            Contact us
          </ButtonLink>
        </p>
      </ContentSection>

      {/* Tells search engines these are questions and answers. Built from our own text, with "<" escaped. */}
      <JsonLd data={faqJsonLd()} />
    </ContentPage>
  );
}
