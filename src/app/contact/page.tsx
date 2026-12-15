import type { Metadata } from "next";
import Link from "next/link";
import { ClockIcon, EnvelopeSimpleIcon } from "@phosphor-icons/react/dist/ssr";
import { PuffText } from "@/components/brand/puff-text";
import { ContactForm } from "@/components/forms/contact-form";
import { siteConfig } from "@/config/site";
import { serverFeatures } from "@/lib/env.server";

const { email, responseTime } = siteConfig.contact;

export const metadata: Metadata = {
  title: "Contact",
  description: `Ask ${siteConfig.name} about an order, a card in the shop or selling your cards. We reply ${responseTime}.`,
  alternates: { canonical: "/contact" },
};

/** "within one business day" -> "Within one business day", for use on its own line. */
function sentenceCase(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Pages that answer the most common questions, so people can skip the wait for a reply. */
const helpLinks = [
  {
    href: "/shipping-returns",
    label: "Shipping and returns",
    detail: "Delivery options, costs and how to send something back.",
  },
  {
    href: "/faq",
    label: "Common questions",
    detail: "Answers to the things people ask us most.",
  },
  {
    href: "/sell",
    label: "Sell your cards",
    detail: "Selling to us has its own short form.",
  },
] as const;

export default function ContactPage() {
  return (
    <div className="shell pt-10 pb-6 sm:pt-14">
      <header>
        <PuffText as="h1" text="Get in touch" animate className="display-lg" />
        <p className="lede mt-5">
          Ask about an order, a card in the shop, or anything else you would like to know. We reply {responseTime}.
        </p>
      </header>

      <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:gap-10">
        <section aria-labelledby="contact-form-heading" className="sticker p-5 sm:p-8">
          <h2 id="contact-form-heading" className="display-md mb-5">
            Send us a message
          </h2>
          <ContactForm connected={serverFeatures.supabaseAdmin} />
        </section>

        <aside aria-label="Contact details and quick answers" className="flex flex-col gap-8">
          <section aria-labelledby="contact-details-heading" className="sticker sticker-cocoa bg-cream p-6">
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
                  <a className="link inline-block py-1 [overflow-wrap:anywhere]" href={`mailto:${email}`}>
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
            </dl>
          </section>

          <section aria-labelledby="contact-help-heading" className="sticker bg-foam p-6">
            <h2 id="contact-help-heading" className="display-sm">
              It might already be answered
            </h2>
            <ul className="mt-4 flex flex-col gap-4">
              {helpLinks.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="link inline-block py-1">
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
