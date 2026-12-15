import type { Metadata } from "next";
import { ContentPage, ContentSection, PolicyMeta, type RelatedLink } from "@/components/content/content-page";
import { siteConfig } from "@/config/site";
import { termsSections } from "@/content/terms";

export const metadata: Metadata = {
  title: "Terms",
  description: `The terms for using the ${siteConfig.name} website: what sending a form means, how an offer is agreed, and why vending dates can change.`,
  alternates: { canonical: "/terms" },
};

const related: readonly RelatedLink[] = [
  { href: "/privacy", label: "Privacy policy", detail: "What we know about you, and who else handles it." },
  { href: "/faq", label: "Questions", detail: "Quick answers about selling, offers and meeting us." },
  { href: "/contact", label: "Contact", detail: "Ask us about anything on this page." },
];

export default function TermsPage() {
  return (
    <ContentPage
      title="Terms"
      lede={`The terms for using this website and for sending ${siteConfig.name} a form. We have kept them short and in plain words.`}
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
