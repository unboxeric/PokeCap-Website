import type { Metadata } from "next";
import { ContentPage, ContentSection, type RelatedLink } from "@/components/content/content-page";
import { FaqAccordion, type FaqAccordionGroup } from "@/components/content/faq-accordion";
import { Prose } from "@/components/content/prose";
import { JsonLd } from "@/components/shop/json-ld";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { faqGroups, faqJsonLd } from "@/content/faq";

export const metadata: Metadata = {
  title: "Questions and answers",
  description: `Answers about ordering from ${siteConfig.name}: card condition, shipping, returns, graded cards and selling your cards to us.`,
  alternates: { canonical: "/faq" },
};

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
  { href: "/shipping-returns", label: "Shipping and returns", detail: "Delivery costs, times and how returns work, in full." },
  { href: "/condition-guide", label: "Condition guide", detail: "What each condition grade means, with pictures." },
  { href: "/sell", label: "Sell your cards", detail: "Tell us what you have and we will email you." },
];

export default function FaqPage() {
  return (
    <ContentPage
      title="Questions and answers"
      lede="The things people ask before they buy from us or sell to us. Pick a question to see its answer."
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
