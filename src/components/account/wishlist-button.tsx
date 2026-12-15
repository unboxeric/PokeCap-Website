import { Suspense } from "react";
import { HeartIcon } from "@phosphor-icons/react/dist/ssr";
import { capClass } from "@/components/ui/button";
import { accountDataAvailable, isInWishlist } from "@/lib/account/queries";
import { getUserSession } from "@/lib/auth/session";
import { serverFeatures } from "@/lib/env.server";
import { WishlistSignInLink } from "./wishlist-sign-in-link";
import { WishlistToggle } from "./wishlist-toggle";

interface WishlistButtonProps {
  productId: string;
  productName: string;
  /**
   * Where to come back to after signing in. Optional: left out, it is the
   * page the button is on.
   */
  returnTo?: string;
}

/**
 * "Save to wishlist" for a product.
 *
 * - Signed in: a toggle button that knows whether the product is already saved.
 * - Signed out, or accounts not switched on (demo mode): a link to sign in
 *   that comes back to this product afterwards.
 *
 * Who is signed in is only known per request, so that part sits in its own
 * <Suspense>. Any page can use this component without slowing its own shell
 * down; a same-sized placeholder holds the spot for the moment it takes.
 */
export function WishlistButton({ productId, productName, returnTo }: WishlistButtonProps) {
  return (
    <Suspense fallback={<WishlistPlaceholder />}>
      {serverFeatures.clerk ? (
        <WishlistForVisitor productId={productId} productName={productName} returnTo={returnTo} />
      ) : (
        <WishlistSignInLink productName={productName} returnTo={returnTo} />
      )}
    </Suspense>
  );
}

async function WishlistForVisitor({ productId, productName, returnTo }: WishlistButtonProps) {
  const session = await getUserSession();
  if (!session) return <WishlistSignInLink productName={productName} returnTo={returnTo} />;

  // A wishlist hiccup must never take a product page down with it: fall back to "not saved".
  const saved = accountDataAvailable ? await isInWishlist(session, productId).catch(() => false) : false;

  // The key makes the button start over if the saved state changed elsewhere (the wishlist page, another tab).
  return <WishlistToggle key={String(saved)} productId={productId} productName={productName} initialSaved={saved} />;
}

/** Same size and shape as the real control, but inert and hidden from assistive technology. */
function WishlistPlaceholder() {
  return (
    <span aria-hidden="true" className={capClass({ tone: "paper" }, "pointer-events-none opacity-60")}>
      <HeartIcon size={22} weight="bold" />
      Save to wishlist
    </span>
  );
}
