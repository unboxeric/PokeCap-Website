import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountEmpty, AccountHeader, AccountLoading, DatabaseOffNotice } from "@/components/account/account-parts";
import { OrderList } from "@/components/account/order-list";
import { ButtonLink } from "@/components/ui/button";
import { accountDataAvailable, listOrders } from "@/lib/account/queries";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Your orders" };

/** Every order the customer has paid for, newest first. */
export default function OrdersPage() {
  return (
    <>
      <AccountHeader title="Your orders">Everything you have bought while signed in, newest first.</AccountHeader>
      <Suspense fallback={<AccountLoading label="Loading your orders" />}>
        <Orders />
      </Suspense>
    </>
  );
}

async function Orders() {
  const session = await requireUser("/account/orders");
  if (!accountDataAvailable) return <DatabaseOffNotice what="Your orders" />;

  const orders = await listOrders(session);
  if (orders.length === 0) {
    return (
      <AccountEmpty title="No orders yet">
        <p>Orders you place while signed in show up here, with their status and tracking.</p>
        <ButtonLink href="/shop" tone="lagoon">
          Browse the shop
        </ButtonLink>
      </AccountEmpty>
    );
  }
  return <OrderList orders={orders} />;
}
