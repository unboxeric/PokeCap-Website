"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartIcon } from "@phosphor-icons/react";
import { capClass } from "@/components/ui/button";
import { signInHref } from "@/lib/account/nav";

/**
 * What a signed-out visitor gets in place of the wishlist button: a link to
 * the sign-in page that brings them back to the product afterwards. (The
 * sign-in page only accepts a path on this site as the way back.)
 *
 * It reads the current address, so render it inside <Suspense>.
 */
export function WishlistSignInLink({ productName, returnTo }: { productName: string; returnTo?: string }) {
  const pathname = usePathname();

  return (
    <Link href={signInHref(returnTo ?? pathname)} className={capClass({ tone: "paper" })}>
      <HeartIcon size={22} weight="bold" aria-hidden="true" />
      Sign in to save
      <span className="visually-hidden"> {productName} to your wishlist</span>
    </Link>
  );
}
