import Link from "next/link";
import { HeartIcon } from "@phosphor-icons/react/dist/ssr";
import { ButtonLink } from "@/components/ui/button";
import type { OrderSummary } from "@/lib/account/types";
import { plural } from "@/lib/utils";
import { AccountEmpty, AccountPanel } from "./account-parts";
import { OrderList } from "./order-list";

/** The account overview, drawn from plain values: a greeting, the latest orders and the wishlist count. */
export function OverviewPanels({
  name,
  email,
  orders,
  wishlistCount,
}: {
  name: string | null;
  email: string | null;
  orders: OrderSummary[];
  wishlistCount: number;
}) {
  return (
    <>
      <p className="lede mt-4 [overflow-wrap:anywhere]">
        {name ? `Hi ${name}.` : "Hello."} {email ? `You are signed in as ${email}.` : "You are signed in."}
      </p>

      <div className="mt-8 grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <AccountPanel
          heading="Latest orders"
          headingId="overview-orders-heading"
          action={
            orders.length > 0 ? (
              <Link href="/account/orders" className="link inline-flex min-h-11 items-center">
                See all orders
              </Link>
            ) : null
          }
        >
          {orders.length > 0 ? (
            <OrderList orders={orders} headingLevel={3} />
          ) : (
            <AccountEmpty title="No orders yet">
              <p>Orders you place while signed in show up here.</p>
              <ButtonLink href="/shop" tone="lagoon">
                Browse the shop
              </ButtonLink>
            </AccountEmpty>
          )}
        </AccountPanel>

        <AccountPanel heading="Wishlist" headingId="overview-wishlist-heading" className="sticker-cocoa bg-cream">
          <p className="flex items-center gap-3">
            <HeartIcon aria-hidden="true" weight="fill" className="size-9 shrink-0 text-berry" />
            <span className="font-display text-[1.35rem] leading-tight font-semibold">
              {wishlistCount === 0 ? "Nothing saved yet" : plural(wishlistCount, "saved card")}
            </span>
          </p>
          <p className="mt-3 text-ink-soft">
            {wishlistCount === 0
              ? "Choose “Save to wishlist” on any card in the shop to keep it here for later."
              : "Cards you saved to come back to."}
          </p>
          <p className="mt-4">
            <ButtonLink href={wishlistCount === 0 ? "/shop" : "/account/wishlist"} tone="paper">
              {wishlistCount === 0 ? "Browse the shop" : "Open your wishlist"}
            </ButtonLink>
          </p>
        </AccountPanel>
      </div>
    </>
  );
}
