"use client";

import { useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import { TrashIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { toggleWishlist } from "@/lib/account/actions";
import { track } from "@/lib/analytics/track";
import { plural } from "@/lib/utils";

export interface WishlistGridItem {
  id: string;
  name: string;
  /** The product tile, already drawn on the server. */
  card: ReactNode;
}

interface WishlistGridProps {
  items: WishlistGridItem[];
  /** Shown once the last saved card has been removed. */
  empty: ReactNode;
  /**
   * What "Remove" does. Defaults to the real server action; the parameter
   * exists so the grid can be shown and tested without a database.
   */
  remove?: (productId: string) => Promise<{ ok: true } | { ok: false; message: string }>;
}

async function removeFromWishlist(productId: string) {
  const result = await toggleWishlist(productId, false);
  return result.ok ? ({ ok: true } as const) : ({ ok: false, message: result.message } as const);
}

/**
 * The saved cards, each with a "Remove" button.
 *
 * Removing answers straight away: the card disappears before the server has
 * replied, and comes back with a message if it could not be removed. Keyboard
 * focus moves to the next card's button (or to the count line when none are
 * left), so it is never dropped, and the change is announced.
 */
export function WishlistGrid({ items, empty, remove = removeFromWishlist }: WishlistGridProps) {
  const [shown, hide] = useOptimistic(items, (current, removedId: string) =>
    current.filter((item) => item.id !== removedId),
  );
  const [, startTransition] = useTransition();
  const [announcement, setAnnouncement] = useState("");
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const summary = useRef<HTMLParagraphElement>(null);

  function removeItem(item: WishlistGridItem) {
    // Decide where focus goes before the card (and its button) disappears.
    const index = shown.findIndex((candidate) => candidate.id === item.id);
    const neighbour = shown[index + 1] ?? shown[index - 1];
    (neighbour ? buttons.current.get(neighbour.id) : summary.current)?.focus();

    startTransition(async () => {
      hide(item.id);
      setAnnouncement(`${item.name} removed from your wishlist.`);

      let result: Awaited<ReturnType<typeof remove>>;
      try {
        result = await remove(item.id);
      } catch {
        result = { ok: false, message: "We could not reach the shop. Please check your connection and try again." };
      }

      if (result.ok) {
        track("wishlist_removed", { product_id: item.id });
      } else {
        // The card comes back by itself when this transition ends.
        setAnnouncement(`${item.name} could not be removed.`);
        toast.error(result.message);
      }
    });
  }

  return (
    <>
      <p ref={summary} tabIndex={-1} className="mb-5 text-ink-soft outline-none">
        {shown.length === 0 ? "No saved cards." : `${plural(shown.length, "saved card")}.`}
      </p>
      <p role="status" className="visually-hidden">
        {announcement}
      </p>

      {shown.length === 0 ? (
        empty
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5">
          {shown.map((item) => (
            <li key={item.id} className="flex min-w-0 flex-col">
              <div className="flex-1">{item.card}</div>
              <Button
                ref={(element) => {
                  if (element) buttons.current.set(item.id, element);
                  else buttons.current.delete(item.id);
                }}
                tone="paper"
                size="sm"
                className="mt-3 w-full"
                onClick={() => removeItem(item)}
              >
                <TrashIcon size={18} weight="bold" aria-hidden="true" />
                Remove
                <span className="visually-hidden"> {item.name} from your wishlist</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
