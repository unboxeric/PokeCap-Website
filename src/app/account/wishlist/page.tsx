import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountEmpty, AccountHeader, AccountLoading, DatabaseOffNotice } from "@/components/account/account-parts";
import { WishlistGrid } from "@/components/account/wishlist-grid";
import { ProductCard } from "@/components/cards/product-card";
import { ButtonLink } from "@/components/ui/button";
import { accountDataAvailable, listWishlist } from "@/lib/account/queries";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Your wishlist" };

/** The cards the customer has saved for later. */
export default function WishlistPage() {
  return (
    <>
      <AccountHeader title="Your wishlist">Cards you saved to come back to.</AccountHeader>
      <Suspense fallback={<AccountLoading label="Loading your wishlist" />}>
        <Wishlist />
      </Suspense>
    </>
  );
}

async function Wishlist() {
  const session = await requireUser("/account/wishlist");
  if (!accountDataAvailable) return <DatabaseOffNotice what="Your wishlist" />;

  const products = await listWishlist(session);

  return (
    <WishlistGrid
      items={products.map((product) => ({
        id: product.id,
        name: product.name,
        card: <ProductCard product={product} headingLevel={2} />,
      }))}
      empty={<WishlistEmpty />}
    />
  );
}

function WishlistEmpty() {
  return (
    <AccountEmpty title="Nothing saved yet">
      <p>Choose “Save to wishlist” on any card in the shop and it will wait for you here.</p>
      <ButtonLink href="/shop" tone="lagoon">
        Browse the shop
      </ButtonLink>
    </AccountEmpty>
  );
}
