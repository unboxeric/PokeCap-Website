import type { Metadata } from "next";
import { Suspense } from "react";
import { PuffText } from "@/components/brand/puff-text";
import { AccountLoading, DatabaseOffNotice } from "@/components/account/account-parts";
import { OverviewPanels } from "@/components/account/overview-panels";
import { accountDataAvailable, getProfile, listOrders, listWishlist } from "@/lib/account/queries";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Your account" };

/** Account overview: a greeting, the latest orders and the wishlist at a glance. */
export default function AccountOverviewPage() {
  return (
    <>
      <PuffText as="h1" text="Your account" animate className="display-lg" />
      <Suspense fallback={<AccountLoading label="Loading your overview" className="mt-6" />}>
        <Overview />
      </Suspense>
    </>
  );
}

async function Overview() {
  const session = await requireUser("/account");

  if (!accountDataAvailable) {
    return (
      <div className="mt-6">
        <DatabaseOffNotice what="Your orders and wishlist" />
      </div>
    );
  }

  const [profile, orders, wishlist] = await Promise.all([
    getProfile(session),
    listOrders(session, 3),
    listWishlist(session),
  ]);

  return (
    <OverviewPanels
      name={profile?.displayName ?? null}
      email={profile?.email ?? null}
      orders={orders}
      wishlistCount={wishlist.length}
    />
  );
}
