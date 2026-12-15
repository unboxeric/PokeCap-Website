import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountEmpty, AccountHeader, AccountLoading, DatabaseOffNotice } from "@/components/account/account-parts";
import { SellRequestList } from "@/components/account/sell-request-list";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { accountDataAvailable, listSellRequests } from "@/lib/account/queries";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Your sell requests" };

/** The "sell us your cards" requests the customer sent while signed in. */
export default function SellRequestsPage() {
  return (
    <>
      <AccountHeader title="Your sell requests">
        Cards you have offered to sell to us, with where each request is up to.
      </AccountHeader>
      <Suspense fallback={<AccountLoading label="Loading your sell requests" />}>
        <SellRequests />
      </Suspense>
    </>
  );
}

async function SellRequests() {
  const session = await requireUser("/account/sell-requests");
  if (!accountDataAvailable) return <DatabaseOffNotice what="Your sell requests" />;

  const requests = await listSellRequests(session);
  if (requests.length === 0) {
    return (
      <AccountEmpty title="No sell requests yet">
        <p>Requests you send while signed in show up here, along with any offer we make.</p>
        <ButtonLink href="/sell" tone="lagoon">
          Sell your cards
        </ButtonLink>
      </AccountEmpty>
    );
  }

  return (
    <>
      <SellRequestList requests={requests} />
      <p className="mt-7 text-[0.95rem] text-ink-soft">
        A question about a request or an offer? Email{" "}
        <a className="link [overflow-wrap:anywhere]" href={`mailto:${siteConfig.contact.email}`}>
          {siteConfig.contact.email}
        </a>
        . We reply {siteConfig.contact.responseTime}.
      </p>
    </>
  );
}
