import type { Metadata } from "next";
import { EnvelopeSimpleIcon, GiftIcon, PackageIcon } from "@phosphor-icons/react/dist/ssr";
import { ContentPage, ContentSection, PolicyMeta, type RelatedLink, type TocEntry } from "@/components/content/content-page";
import { Prose } from "@/components/content/prose";
import { Price } from "@/components/ui/price";
import { siteConfig } from "@/config/site";
import { facts } from "@/content/facts";
import { deliverySections, returnsSections, shippingCostNotes, shippingSections } from "@/content/shipping-returns";

export const metadata: Metadata = {
  title: "Shipping and returns",
  description: `Where ${siteConfig.name} ships, what tracked shipping costs, how long delivery takes, and how returns and refunds work.`,
  alternates: { canonical: "/shipping-returns" },
};

const sections = [...shippingSections, ...deliverySections, ...returnsSections];
const toc: readonly TocEntry[] = sections.map(({ id, title }) => ({ id, title }));

const related: readonly RelatedLink[] = [
  { href: "/faq", label: "Questions", detail: "Quick answers about ordering, shipping and selling." },
  { href: "/condition-guide", label: "Condition guide", detail: "What each condition grade means." },
  { href: "/contact", label: "Contact", detail: `Something not covered here? We reply ${siteConfig.contact.responseTime}.` },
];

const rateIcons = { standard: EnvelopeSimpleIcon, parcel: PackageIcon } as const;

/** The flat rates as tiles rather than a table, so they read well on a phone. */
function ShippingRates() {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {facts.shippingRows.map((row) => {
        const Icon = rateIcons[row.key];
        return (
          <li key={row.key} className="sticker flex flex-col p-5">
            <Icon aria-hidden="true" weight="duotone" className="size-9 text-teal-deep" />
            <h3 className="display-sm mt-3">{row.label}</h3>
            <p className="mt-3">
              <Price amountCents={row.amountCents} currency={facts.currency} />
            </p>
            <dl className="mt-4 flex flex-col gap-3 text-[0.98rem]">
              <div>
                <dt className="font-bold">Used for</dt>
                <dd className="text-ink-soft">{row.appliesTo}</dd>
              </div>
              <div>
                <dt className="font-bold">Estimated delivery</dt>
                <dd className="text-ink-soft">{row.delivery}</dd>
              </div>
            </dl>
          </li>
        );
      })}
      {facts.freeShippingOver ? (
        <li className="sticker sticker-cocoa flex flex-col bg-cream p-5 sm:col-span-2 lg:col-span-1">
          <GiftIcon aria-hidden="true" weight="duotone" className="size-9 text-caramel-deep" />
          <h3 className="display-sm mt-3">Free tracked shipping</h3>
          <p className="mt-3">
            <span className="price-tag">
              <span className="visually-hidden">Price: </span>
              Free
            </span>
          </p>
          <dl className="mt-4 flex flex-col gap-3 text-[0.98rem]">
            <div>
              <dt className="font-bold">Used for</dt>
              <dd className="text-ink-soft">Any order of {facts.freeShippingOver} or more</dd>
            </div>
            <div>
              <dt className="font-bold">Estimated delivery</dt>
              <dd className="text-ink-soft">The same as the rate it replaces</dd>
            </div>
          </dl>
        </li>
      ) : null}
    </ul>
  );
}

export default function ShippingReturnsPage() {
  return (
    <ContentPage
      title="Shipping and returns"
      lede={`We ship to ${facts.shipsTo}, always with tracking. Here is what it costs, how long it takes, and what to do if you need to send something back.`}
      meta={<PolicyMeta />}
      toc={toc}
      related={related}
    >
      {shippingSections.map((section) =>
        section.id === "cost" ? (
          <ContentSection key={section.id} id={section.id} title={section.title} measure={false}>
            <Prose blocks={section.blocks} className="prose-measure" />
            <ShippingRates />
            <Prose blocks={shippingCostNotes} className="prose-measure" />
          </ContentSection>
        ) : (
          <ContentSection key={section.id} {...section} />
        ),
      )}
      {[...deliverySections, ...returnsSections].map((section) => (
        <ContentSection key={section.id} {...section} />
      ))}
    </ContentPage>
  );
}
