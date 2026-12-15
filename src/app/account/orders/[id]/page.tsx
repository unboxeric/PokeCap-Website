import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AccountHeader, AccountLoading, DatabaseOffNotice } from "@/components/account/account-parts";
import { OrderDetail } from "@/components/account/order-detail";
import { accountDataAvailable, getOrder } from "@/lib/account/queries";
import { isUuid } from "@/lib/account/schema";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Order details" };

type Params = Promise<{ id: string }>;

/**
 * One order. The ID in the address is only known per request, so everything
 * that depends on it sits inside <Suspense>.
 */
export default function OrderPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<AccountLoading label="Loading this order" />}>
      <OrderForCustomer params={params} />
    </Suspense>
  );
}

async function OrderForCustomer({ params }: { params: Params }) {
  const { id } = await params;
  const wellFormed = isUuid(id);

  // Sign-in comes first, so a signed-out visitor is never told whether an address is real.
  const session = await requireUser(wellFormed ? `/account/orders/${id}` : "/account/orders");

  // Junk in the address is "not found" before it can reach the database.
  if (!wellFormed) notFound();

  if (!accountDataAvailable) {
    return (
      <>
        <AccountHeader title="Order details" />
        <DatabaseOffNotice what="This order" />
      </>
    );
  }

  // Null for an ID that does not exist AND for somebody else's order: both are simply "not found".
  const order = await getOrder(session, id);
  if (!order) notFound();

  return <OrderDetail order={order} />;
}
