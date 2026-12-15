import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { ContentPage, ContentSection, type RelatedLink } from "@/components/content/content-page";
import { FaqAccordion, type FaqAccordionGroup } from "@/components/content/faq-accordion";
import { JsonLd } from "@/components/content/json-ld";
import { Prose } from "@/components/content/prose";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { faqGroups, faqJsonLd } from "@/content/faq";

export const metadata: Metadata = pageMetadata({
  title: "Selling Pokémon cards: questions and answers",
  description:
    "Answers about selling Pokémon cards to PokeCap in Ottawa: how offers work, condition, photos, graded cards, meeting in person and your details.",
  path: "/faq",
});

/** The answers are turned into HTML here, on the server, and handed to the accordion ready to show. */
const groups: readonly FaqAccordionGroup[] = faqGroups.map((group) => ({
  id: group.id,
  title: group.title,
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
  { href: "/schedule", label: "Vending schedule", detail: "The shows and markets where we have a table next." },
];

export default function FaqPage() {
  return (
    <ContentPage
      title="Questions and answers"
      lede="The things people ask before they sell cards to us or come to find us at a show. Pick a question to see its answer."
      toc={faqGroups.map(({ id, title }) => ({ id, title }))}
      related={related}
    >
      <FaqAccordion groups={groups} />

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
