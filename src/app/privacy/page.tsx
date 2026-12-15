import type { Metadata } from "next";
import { ContentPage, ContentSection, PolicyMeta, type RelatedLink, type TocEntry } from "@/components/content/content-page";
import { Prose } from "@/components/content/prose";
import { siteConfig } from "@/config/site";
import { emailLink } from "@/content/facts";
import { dataProcessors, privacyDetailSections, privacyIntroSections } from "@/content/privacy";
import { p } from "@/content/rich-text";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: `What personal information ${siteConfig.name} collects, why, which companies handle it for us, and the choices you have.`,
  alternates: { canonical: "/privacy" },
};

const SERVICES_ID = "services";
const CONTACT_ID = "contact";

const toc: readonly TocEntry[] = [
  ...privacyIntroSections.map(({ id, title }) => ({ id, title })),
  { id: SERVICES_ID, title: "Companies that handle information for us" },
  ...privacyDetailSections.map(({ id, title }) => ({ id, title })),
  { id: CONTACT_ID, title: "Contact us about privacy" },
];

const related: readonly RelatedLink[] = [
  { href: "/terms", label: "Terms", detail: "The terms for buying from us and using the site." },
  { href: "/shipping-returns", label: "Shipping and returns", detail: "Delivery costs, times and how returns work." },
  { href: "/contact", label: "Contact", detail: "Ask us anything, including about your information." },
];

export default function PrivacyPage() {
  return (
    <ContentPage
      title="Privacy policy"
      lede={`This page explains, in plain words, what ${siteConfig.name} knows about you, why, and who else handles it.`}
      meta={<PolicyMeta />}
      toc={toc}
      related={related}
    >
      {privacyIntroSections.map((section) => (
        <ContentSection key={section.id} {...section} />
      ))}

      <ContentSection id={SERVICES_ID} title="Companies that handle information for us" measure={false}>
        <p className="prose-measure">
          We use a small number of well-known services to run the shop. Each one only receives what it needs for its
          job, and each has its own privacy policy.
        </p>
        <ul className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-2">
          {dataProcessors.map((processor) => (
            <li key={processor.name} className="sticker sticker-flat flex flex-col p-5">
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
                <a href={processor.policyUrl} className="link inline-flex min-h-11 items-center" rel="noreferrer">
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
          ]}
        />
      </ContentSection>
    </ContentPage>
  );
}
