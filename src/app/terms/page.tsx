import type { Metadata } from "next";
import { ContentPage, ContentSection, PolicyMeta, type RelatedLink } from "@/components/content/content-page";
import { siteConfig } from "@/config/site";
import { termsSections } from "@/content/terms";

export const metadata: Metadata = {
  title: "Terms",
  description: `The terms for buying from ${siteConfig.name}, selling cards to us and using this website, in plain language.`,
  alternates: { canonical: "/terms" },
};

const related: readonly RelatedLink[] = [
  { href: "/shipping-returns", label: "Shipping and returns", detail: "Delivery costs, times and how returns work." },
  { href: "/privacy", label: "Privacy policy", detail: "What we know about you, and who else handles it." },
  { href: "/condition-guide", label: "Condition guide", detail: "What each condition grade means." },
];

export default function TermsPage() {
  return (
    <ContentPage
      title="Terms"
      lede={`The terms for buying from ${siteConfig.name}, selling cards to us and using this website. We have kept them short and in plain words.`}
      meta={<PolicyMeta />}
      toc={termsSections.map(({ id, title }) => ({ id, title }))}
      related={related}
    >
      {termsSections.map((section) => (
        <ContentSection key={section.id} {...section} />
      ))}
    </ContentPage>
  );
}
