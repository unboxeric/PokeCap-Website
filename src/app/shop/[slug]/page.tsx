import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircleIcon, PackageIcon, WarningCircleIcon, XCircleIcon } from "@phosphor-icons/react/dist/ssr";
import { WishlistButton } from "@/components/account/wishlist-button";
import { ProductCard } from "@/components/cards/product-card";
import { AddToCart } from "@/components/cart/add-to-cart";
import { Breadcrumbs } from "@/components/shop/breadcrumbs";
import { InfoAccordion, type InfoAccordionItem } from "@/components/shop/info-accordion";
import { JsonLd } from "@/components/shop/json-ld";
import { ProductGallery } from "@/components/shop/product-gallery";
import { ProductViewTracker } from "@/components/shop/trackers";
import { Chip } from "@/components/ui/chip";
import { Price } from "@/components/ui/price";
import { siteConfig } from "@/config/site";
import { conditionSummaries } from "@/lib/catalog/conditions";
import {
  gradeLabel,
  isProductSlug,
  metaDescription,
  setLine,
  stockLabel,
  stockLevel,
  stockTone,
} from "@/lib/catalog/describe";
import { getProductBySlug, getRelatedProducts, listProductSlugs } from "@/lib/catalog/queries";
import { EMPTY_SHOP_QUERY, shopHref } from "@/lib/catalog/search-params";
import { breadcrumbJsonLd, productJsonLd, type Crumb } from "@/lib/catalog/structured-data";
import { categoryLabels, conditionLabels, type Product } from "@/lib/catalog/types";
import { quoteShipping } from "@/lib/checkout/shipping";
import { shipsToText } from "@/lib/checkout/ships-to";
import { publicEnv } from "@/lib/env";
import { formatMoney } from "@/lib/utils";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * This page reads the slug before it renders anything, on purpose: an address
 * that matches no listing must answer with a real "404 Not Found", and that is
 * only possible while nothing has been sent yet. The price is that Next.js
 * cannot show a shared placeholder the instant a product link is clicked, so
 * we tell it not to expect one. Listings built ahead of time (see
 * generateStaticParams) are still served as ready-made pages.
 */
export const instant = false;

/**
 * Next.js needs at least one page to build ahead of time. An empty catalogue
 * gets this stand-in, which is not a real listing and simply shows "not found".
 */
const PLACEHOLDER_SLUG = "no-listings-yet";

/** Build the newest listings ahead of time; any other listing is built the first time someone opens it. */
export async function generateStaticParams() {
  const slugs = await listProductSlugs();
  return (slugs.length > 0 ? slugs : [PLACEHOLDER_SLUG]).map((slug) => ({ slug }));
}

/** Look a listing up by the slug in the URL, ignoring anything that cannot be a slug. */
async function findProduct(slug: string): Promise<Product | null> {
  return isProductSlug(slug) ? getProductBySlug(slug) : null;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await findProduct(slug);
  if (!product) return { title: "Listing not found", robots: { index: false, follow: true } };

  const set = setLine(product);
  const title = set ? `${product.name} (${set})` : product.name;
  const description = metaDescription(product);
  const path = `/shop/${product.slug}`;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      title,
      description,
      url: path,
      // Listings without a photo fall back to the site-wide share image.
      ...(product.imageUrls[0] ? { images: [{ url: product.imageUrls[0], alt: `Photo of ${product.name}` }] } : {}),
    },
  };
}

const stockIcons = {
  "in-stock": CheckCircleIcon,
  low: WarningCircleIcon,
  "last-one": WarningCircleIcon,
  "sold-out": XCircleIcon,
} as const;

/** The fold-away explanation of this listing's condition, grade or sealed state. Supplies have none. */
function conditionExplainer(product: Product): InfoAccordionItem | null {
  const guideLink = (
    <p className="mt-3">
      <Link href="/condition-guide" className="link inline-block py-1">
        Read the full condition guide
      </Link>
    </p>
  );

  if (product.gradingCompany && product.grade !== null) {
    return {
      id: "condition",
      title: `What does ${product.gradingCompany} ${product.grade} mean?`,
      content: (
        <>
          <p>
            This card has been examined by {product.gradingCompany}, a card grading company, given a grade of{" "}
            {product.grade} out of 10 and sealed in a hard plastic case, known as a slab. The grade is{" "}
            {product.gradingCompany}&apos;s opinion of the card, so we do not add a condition grade of our own.
          </p>
          {guideLink}
        </>
      ),
    };
  }

  if (product.condition) {
    return {
      id: "condition",
      title: `What does ${conditionLabels[product.condition]} mean?`,
      content: (
        <>
          <p>
            <strong>
              {conditionLabels[product.condition]} ({product.condition}).
            </strong>{" "}
            {conditionSummaries[product.condition]}
          </p>
          {guideLink}
        </>
      ),
    };
  }

  if (product.category === "sealed") {
    return {
      id: "condition",
      title: "What does sealed mean?",
      content: (
        <>
          <p>Sealed product is sold unopened, in the wrap it left the factory in, so it has no condition grade.</p>
          {guideLink}
        </>
      ),
    };
  }

  return null;
}

/** Rows for the details list. Only facts the listing actually has are shown. */
function detailRows(product: Product): { label: string; value: ReactNode }[] {
  const rows: { label: string; value: ReactNode }[] = [
    {
      label: "Category",
      value: (
        <Link href={shopHref(EMPTY_SHOP_QUERY, { category: product.category })} className="link">
          {categoryLabels[product.category]}
        </Link>
      ),
    },
  ];
  if (product.setName) {
    rows.push({
      label: "Set",
      value: (
        <Link href={shopHref(EMPTY_SHOP_QUERY, { set: product.setName })} className="link">
          {product.setName}
        </Link>
      ),
    });
  }
  if (product.cardNumber) rows.push({ label: "Card number", value: product.cardNumber });
  if (product.rarity) rows.push({ label: "Rarity", value: product.rarity });
  if (product.condition) {
    rows.push({ label: "Condition", value: `${conditionLabels[product.condition]} (${product.condition})` });
  }
  if (product.finish) rows.push({ label: "Finish", value: product.finish });
  if (product.category !== "accessories") rows.push({ label: "Language", value: product.language });
  if (product.gradingCompany) rows.push({ label: "Graded by", value: product.gradingCompany });
  if (product.grade !== null) rows.push({ label: "Grade", value: `${product.grade} out of 10` });
  if (product.certNumber) rows.push({ label: "Certification number", value: product.certNumber });
  return rows;
}

/** What it costs to post this item on its own, straight from the rates in src/config/site.ts. */
function ShippingSummary({ product }: { product: Product }) {
  const quote = quoteShipping({ subtotalCents: product.priceCents, categories: [product.category] });
  const freeOver = siteConfig.commerce.shipping.freeOver;
  if (!quote) return null;

  return (
    <section aria-labelledby="shipping-heading" className="sticker sticker-flat bg-foam p-5">
      <h2 id="shipping-heading" className="display-sm flex items-center gap-2">
        <PackageIcon size={24} weight="duotone" aria-hidden="true" className="shrink-0 text-teal-deep" />
        Shipping and returns
      </h2>
      <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5">
        <li>We ship to {shipsToText()}.</li>
        {quote.kind === "free" ? (
          <li>
            This listing ships free: orders of {formatMoney(freeOver ?? 0, product.currency)} or more get free tracked
            shipping.
          </li>
        ) : (
          <li>
            {quote.label}: {formatMoney(quote.amountCents, product.currency)} when ordered on its own.
            {freeOver !== null ? ` Free on orders of ${formatMoney(freeOver, product.currency)} or more.` : null}
          </li>
        )}
        <li>
          Estimated delivery: {quote.minDays} to {quote.maxDays} business days.
        </li>
        <li>The shipping price for your whole order is shown in your cart before you pay.</li>
      </ul>
      <p className="mt-3">
        <Link href="/shipping-returns" className="link inline-block py-1">
          How shipping and returns work
        </Link>
      </p>
    </section>
  );
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await findProduct(slug);
  if (!product) notFound();

  const related = await getRelatedProducts(product, 4);
  const set = setLine(product);
  const grade = product.gradingCompany ? gradeLabel(product) : null;
  const level = stockLevel(product.available);
  const StockIcon = stockIcons[level];
  const explainer = conditionExplainer(product);
  const description = product.description.trim();

  const crumbs: Crumb[] = [
    { name: "Shop", path: "/shop" },
    { name: categoryLabels[product.category], path: shopHref(EMPTY_SHOP_QUERY, { category: product.category }) },
    { name: product.name, path: `/shop/${product.slug}` },
  ];

  return (
    <div className="shell pt-6 pb-16 sm:pt-8">
      <JsonLd data={productJsonLd(product, publicEnv.siteUrl, siteConfig.name)} />
      <JsonLd data={breadcrumbJsonLd(crumbs, publicEnv.siteUrl)} />
      <ProductViewTracker
        productId={product.id}
        slug={product.slug}
        category={product.category}
        priceCents={product.priceCents}
        currency={product.currency}
        inStock={product.available > 0}
      />

      <Breadcrumbs crumbs={crumbs} />

      <article className="mt-4 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-14">
        {/* On wide screens the picture stays in view while the details scroll past. */}
        <div className="lg:sticky lg:top-28">
          <ProductGallery product={product} />
        </div>

        <div className="min-w-0">
          <h1 className="display-lg [overflow-wrap:anywhere]">{product.name}</h1>
          {set ? <p className="lede mt-2">{set}</p> : null}

          <ul aria-label="Key facts" className="mt-4 flex flex-wrap gap-2 empty:hidden">
            {grade ? (
              <li>
                <Chip tone="caramel">
                  <span className="visually-hidden">Grade: </span>
                  {grade}
                </Chip>
              </li>
            ) : null}
            {product.condition ? (
              <li>
                <Chip tone="aqua">
                  <span className="visually-hidden">Condition: </span>
                  {conditionLabels[product.condition]}
                </Chip>
              </li>
            ) : null}
            {product.finish ? (
              <li>
                <Chip>
                  <span className="visually-hidden">Finish: </span>
                  {product.finish}
                </Chip>
              </li>
            ) : null}
            {product.category !== "accessories" ? (
              <li>
                <Chip>
                  <span className="visually-hidden">Language: </span>
                  {product.language}
                </Chip>
              </li>
            ) : null}
          </ul>

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
            <Price
              amountCents={product.priceCents}
              currency={product.currency}
              compareAtCents={product.compareAtCents}
              className="[&_.price-tag]:px-4 [&_.price-tag]:py-1.5 [&_.price-tag]:text-[1.7rem] [&_s]:text-base"
            />
            <Chip tone={stockTone(product.available)} className="text-[0.9rem]">
              <StockIcon size={16} weight="fill" aria-hidden="true" />
              {stockLabel(product)}
            </Chip>
          </div>

          <div className="mt-6 flex flex-wrap items-start gap-x-4 gap-y-3">
            <AddToCart product={product} />
            {/* The heart needs to know who is signed in, which is only known per request. */}
            <Suspense fallback={null}>
              <WishlistButton productId={product.id} productName={product.name} />
            </Suspense>
          </div>

          {description ? (
            <section aria-labelledby="about-heading" className="mt-10">
              <h2 id="about-heading" className="display-sm">
                About this listing
              </h2>
              <p className="prose-measure mt-3 whitespace-pre-line">{description}</p>
            </section>
          ) : null}

          <section aria-labelledby="details-heading" className="mt-10">
            <h2 id="details-heading" className="display-sm">
              Details
            </h2>
            <dl className="mt-3 max-w-xl divide-y-2 divide-dashed divide-pine/20 border-y-2 border-dashed border-pine/20">
              {detailRows(product).map((row) => (
                <div key={row.label} className="grid grid-cols-[minmax(0,11rem)_minmax(0,1fr)] gap-4 py-2.5">
                  <dt className="text-ink-soft">{row.label}</dt>
                  <dd className="font-semibold [overflow-wrap:anywhere]">{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="mt-10 flex max-w-xl flex-col gap-5">
            {explainer ? <InfoAccordion items={[explainer]} /> : null}
            <ShippingSummary product={product} />
          </div>
        </div>
      </article>

      {related.length > 0 ? (
        <section aria-labelledby="related-heading" className="mt-20">
          <h2 id="related-heading" className="display-md">
            You might also like
          </h2>
          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:gap-x-6">
            {related.map((item) => (
              <li key={item.id} className="flex">
                <ProductCard product={item} className="w-full" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
