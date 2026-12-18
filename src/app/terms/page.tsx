import type { Metadata } from "next";
import { HandshakeIcon } from "@phosphor-icons/react/dist/ssr";
import { CapBadge } from "@/components/motion/cap-badge";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { ContentPage, ContentSection, PolicyMeta, type RelatedLink } from "@/components/content/content-page";
import { PagePhoto } from "@/components/guides/figures/guide-photo";
import { siteConfig } from "@/config/site";
import { termsSections } from "@/content/terms";

export const metadata: Metadata = pageMetadata({
  title: "Terms of use",
  description:
    "The terms for using the PokeCap website: what sending a form means, how an offer is agreed, and why show dates can change.",
  path: "/terms",
});

const related: readonly RelatedLink[] = [
  { href: "/privacy", label: "Privacy policy", detail: "What we know about you, and who else handles it." },
  { href: "/faq", label: "Questions", detail: "Quick answers about selling, offers and meeting us." },
  { href: "/contact", label: "Contact", detail: "Ask us about anything on this page." },
];

export default function TermsPage() {
  return (
    <ContentPage
      title="Terms"
      badge={
        <CapBadge tone="butter" tilt={8}>
          <HandshakeIcon weight="duotone" />
        </CapBadge>
      }
      lede={`The terms for using this website and for sending ${siteConfig.name} a form. We have kept them short and in plain words.`}
      meta={<PolicyMeta />}
      toc={termsSections.map(({ id, title }) => ({ id, title }))}
      related={related}
    >
      {termsSections.map((section) => (
        <ContentSection key={section.id} {...section} />
      ))}

      <PagePhoto page="terms" />
    </ContentPage>
  );
}
