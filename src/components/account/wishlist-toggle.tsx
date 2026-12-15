"use client";

import { useOptimistic, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { HeartIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { toggleWishlist } from "@/lib/account/actions";
import { signInHref } from "@/lib/account/nav";
import { track } from "@/lib/analytics/track";
import { cn } from "@/lib/utils";

interface WishlistToggleProps {
  productId: string;
  productName: string;
  /** Whether the product was saved when the page was drawn on the server. */
  initialSaved: boolean;
  /** The server action behind the button. Only replaced in tests and previews. */
  action?: typeof toggleWishlist;
}

/**
 * The wishlist button for a signed-in customer.
 *
 * It answers the click straight away (the heart fills in before the server
 * has replied) and quietly puts things back, with a message, if saving did
 * not work. It is a toggle button: aria-pressed tells assistive technology
 * whether the product is saved, and the wording and the filled heart tell
 * everybody else.
 */
export function WishlistToggle({ productId, productName, initialSaved, action = toggleWishlist }: WishlistToggleProps) {
  const router = useRouter();
  const pathname = usePathname();
  // What the server last confirmed, and what to show while a click is on its way there.
  const [saved, setSaved] = useState(initialSaved);
  const [shown, setShown] = useOptimistic(saved);
  const [, startTransition] = useTransition();

  function toggle() {
    const wanted = !shown;
    startTransition(async () => {
      setShown(wanted);

      let result: Awaited<ReturnType<typeof toggleWishlist>>;
      try {
        // Says which state is wanted, so a double click can never undo itself.
        result = await action(productId, wanted);
      } catch {
        toast.error("We could not reach the shop. Please check your connection and try again.");
        return;
      }

      if (!result.ok) {
        if (result.code === "signed_out") {
          toast.error(result.message, {
            action: { label: "Sign in", onClick: () => router.push(signInHref(pathname)) },
          });
        } else {
          toast.error(result.message);
        }
        return;
      }

      setSaved(result.saved);
      if (result.saved) {
        track("wishlist_added", { product_id: productId });
        toast.success(`${productName} saved to your wishlist`, {
          action: { label: "View wishlist", onClick: () => router.push("/account/wishlist") },
          duration: 4000,
        });
      } else {
        track("wishlist_removed", { product_id: productId });
        toast.success(`${productName} removed from your wishlist`, { duration: 2500 });
      }
    });
  }

  return (
    <Button tone="paper" aria-pressed={shown} data-pressed={shown} onClick={toggle}>
      <HeartIcon
        size={22}
        weight={shown ? "fill" : "bold"}
        aria-hidden="true"
        className={cn("transition-transform duration-200", shown && "scale-110 text-berry")}
      />
      {shown ? "Saved to wishlist" : "Save to wishlist"}
      <span className="visually-hidden">: {productName}</span>
    </Button>
  );
}
