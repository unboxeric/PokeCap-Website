import type { Metadata } from "next";
import { glassClass } from "@/components/ui/glass";
import { ShieldCheckIcon } from "@phosphor-icons/react/dist/ssr";
import { CapBadge } from "@/components/motion/cap-badge";
import { pageMetadata } from "@/lib/seo/page-metadata";
import {
  ContentPage,
  ContentSection,
  PolicyMeta,
  type RelatedLink,
  type TocEntry,
} from "@/components/content/content-page";
import { Prose } from "@/components/content/prose";
import { PagePhoto } from "@/components/guides/figures/guide-photo";
import { siteConfig } from "@/config/site";
import { emailLink } from "@/content/facts";
import { dataProcessors, privacyDetailSections, privacyIntroSections } from "@/content/privacy";
import { p } from "@/content/rich-text";

export const metadata: Metadata = pageMetadata({
  title: "Privacy policy",
  description:
    "What the PokeCap website knows about you: what the two forms store, which companies handle it for us, and how to have your details deleted.",
  path: "/privacy",
});

const SERVICES_ID = "services";
const CONTACT_ID = "contact";

const toc: readonly TocEntry[] = [
  ...privacyIntroSections.map(({ id, title }) => ({ id, title })),
  { id: SERVICES_ID, title: "Companies that handle information for us" },
  ...privacyDetailSections.map(({ id, title }) => ({ id, title })),
  { id: CONTACT_ID, title: "Contact us about privacy" },
];

const related: readonly RelatedLink[] = [
  { href: "/terms", label: "Terms", detail: "What sending a form means, and the rules for using the site." },
  { href: "/faq", label: "Questions", detail: "Quick answers about selling, offers and meeting us." },
  { href: "/contact", label: "Contact", detail: "Ask us anything, including about your information." },
];

export default function PrivacyPage() {
  return (
    <ContentPage
      title="Privacy policy"
      badge={
        <CapBadge tone="leaf" tilt={-8}>
          <ShieldCheckIcon weight="duotone" />
        </CapBadge>
      }
      lede={`This page explains, in plain words, what the ${siteConfig.name} website knows about you, why, and who else handles it.`}
      meta={<PolicyMeta />}
      toc={toc}
      related={related}
    >
      {privacyIntroSections.map((section) => (
        <ContentSection key={section.id} {...section} />
      ))}

      <ContentSection id={SERVICES_ID} title="Companies that handle information for us" measure={false}>
        <p className="prose-measure">
          We use a small number of well-known services to run the site. Each one only receives what it needs for its
          job, and each has its own privacy policy.
        </p>
        <ul className="glass-stage glass-stage-cool mt-2 grid grid-cols-1 gap-4 md:grid-cols-2">
          {dataProcessors.map((processor) => (
            <li key={processor.name} className={`flex flex-col p-5 ${glassClass("panel")} sticker-flat`}>
              <h3 className="display-sm">{processor.name}</h3>
              <dl className="mt-3 flex flex-1 flex-col gap-3 text-[0.98rem]">
                <div>
                  <dt className="font-bold">What it does for us</dt>
                  <dd className="text-ink-soft">{processor.role}</dd>
                </div>
                <div>
                  <dt className="font-bold">What it receives</dt>
                  <dd className="text-ink-soft">{processor.receives}</dd>
                </div>
              </dl>
              <p className="mt-3">
                <a
                  href={processor.policyUrl}
                  className="link inline-flex min-h-11 items-center"
                  rel="noopener noreferrer"
                >
                  {processor.name} privacy policy
                </a>
              </p>
            </li>
          ))}
        </ul>
      </ContentSection>

      {privacyDetailSections.map((section) => (
        <ContentSection key={section.id} {...section} />
      ))}

      <ContentSection id={CONTACT_ID} title="Contact us about privacy">
        <Prose
          blocks={[
            p(
              "Email ",
              emailLink(),
              ` with any question about this policy or about your information. We reply ${siteConfig.contact.responseTime}.`,
            ),
            p("If anything here is unclear, email us and we will explain it."),
          ]}
        />
      </ContentSection>

      <PagePhoto page="privacy" />
    </ContentPage>
  );
}
