import type { Metadata } from "next";
import { Suspense } from "react";
import { PuffText } from "@/components/brand/puff-text";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { getSession } from "@/lib/auth/session";
import { getCheckoutConfirmation, type Confirmation } from "@/lib/checkout/confirmation";
import { formatMoney } from "@/lib/utils";
import { OrderPlaced } from "./order-placed";

export const metadata: Metadata = {
  title: "Order confirmation",
  robots: { index: false, follow: false },
};

/**
 * Where Stripe sends the shopper after paying. The address carries the
 * Checkout Session ID, so everything that depends on it sits inside
 * <Suspense> (it can only be known at request time).
 */
export default function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string | string[] }>;
}) {
  return (
    <div className="shell py-12 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <Suspense fallback={<Checking />}>
          <Result searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

function Checking() {
  return (
    <div className="sticker p-7 sm:p-10">
      <h1 className="display-md">Checking your order…</h1>
      <p className="lede mt-3" role="status">
        One moment while we look it up.
      </p>
    </div>
  );
}

async function Result({ searchParams }: { searchParams: Promise<{ session_id?: string | string[] }> }) {
  const { session_id: sessionId } = await searchParams;
  const confirmation = await getCheckoutConfirmation(sessionId);

  switch (confirmation.state) {
    case "paid":
    case "processing":
      return <Placed confirmation={confirmation} signedIn={(await getSession()).isAuthenticated} />;
    case "demo":
      return (
        <Panel heading="Checkout is not open yet">
          <p className="lede">
            This shop is in preview, so no payment was taken and no order was placed. Anything in your cart is still
            there.
          </p>
          <Actions>
            <ButtonLink href="/shop" tone="lagoon">
              Back to the shop
            </ButtonLink>
            <ButtonLink href="/cart" tone="paper">
              View your cart
            </ButtonLink>
          </Actions>
        </Panel>
      );
    default:
      return (
        <Panel heading="We could not find an order for this link">
          <p className="lede">
            The link may be incomplete, or the checkout may not have been finished. Nothing has gone wrong with your
            cart.
          </p>
          <p className="mt-4">
            If you have just paid, your order is safe. Write to{" "}
            <a className="link" href={`mailto:${siteConfig.contact.email}`}>
              {siteConfig.contact.email}
            </a>{" "}
            with the email address you used at checkout and we will confirm it {siteConfig.contact.responseTime}.
          </p>
          <Actions>
            <ButtonLink href="/cart" tone="lagoon">
              View your cart
            </ButtonLink>
            <ButtonLink href="/shop" tone="paper">
              Back to the shop
            </ButtonLink>
          </Actions>
        </Panel>
      );
  }
}

function Placed({
  confirmation,
  signedIn,
}: {
  confirmation: Extract<Confirmation, { state: "paid" | "processing" }>;
  signedIn: boolean;
}) {
  const { orderNumber, totalCents, currency } = confirmation;
  const paid = confirmation.state === "paid";

  return (
    <div className="sticker p-7 sm:p-10">
      <OrderPlaced orderNumber={orderNumber} totalCents={totalCents} currency={currency} />
      <PuffText as="h1" text={paid ? "Thank you!" : "Order received"} animate className="display-lg" />
      <p className="lede mt-4">
        {paid
          ? confirmation.confirmed
            ? "Your payment went through and your order is confirmed."
            : "Your payment went through. We are finishing the paperwork on your order, which takes a few seconds."
          : "Your order is placed, and your payment is still being processed by your bank. We will start packing as soon as it clears."}
      </p>

      <dl className="border-pine/25 mt-6 grid gap-x-8 gap-y-4 border-y-2 border-dashed py-5 sm:grid-cols-2">
        <div>
          <dt className="text-ink-soft text-[0.95rem]">Order number</dt>
          <dd className="font-display tabular text-[1.35rem] font-semibold">{orderNumber}</dd>
        </div>
        <div>
          <dt className="text-ink-soft text-[0.95rem]">{paid ? "Total paid" : "Order total"}</dt>
          <dd className="font-display tabular text-[1.35rem] font-semibold">{formatMoney(totalCents, currency)}</dd>
        </div>
      </dl>

      <p className="mt-5">
        Keep the order number handy. If you have a question about this order, write to{" "}
        <a className="link" href={`mailto:${siteConfig.contact.email}`}>
          {siteConfig.contact.email}
        </a>{" "}
        and we will reply {siteConfig.contact.responseTime}.
      </p>

      <Actions>
        {signedIn ? (
          <ButtonLink href="/account" tone="lagoon">
            See your orders
          </ButtonLink>
        ) : null}
        <ButtonLink href="/shop" tone={signedIn ? "paper" : "lagoon"}>
          Keep shopping
        </ButtonLink>
      </Actions>
    </div>
  );
}

function Panel({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <div className="sticker p-7 sm:p-10">
      <h1 className="display-md mb-4">{heading}</h1>
      {children}
    </div>
  );
}

function Actions({ children }: { children: React.ReactNode }) {
  return <div className="mt-7 flex flex-wrap gap-3">{children}</div>;
}
