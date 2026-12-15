"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  use,
  useEffect,
  useOptimistic,
  useRef,
  useTransition,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
} from "react";
import { applyShopPatch, shopHref, type ShopQuery } from "@/lib/catalog/search-params";
import { cn } from "@/lib/utils";

/** The heading that receives keyboard focus after the results change. */
export const RESULTS_HEADING_ID = "shop-results-heading";

interface ApplyOptions {
  /** "replace" swaps the current history entry (filters); "push" adds one (a new search, another page). */
  history?: "push" | "replace";
  /** Scroll back to the top of the page, as a normal link would. */
  scroll?: boolean;
  /** Move keyboard focus to the results heading once the new results are in. */
  focusResults?: boolean;
}

interface ShopNavigation {
  /** What the address bar says right now (confirmed by the server). */
  query: ShopQuery;
  /** The same, plus any change that is still loading. Controls show this so they respond at once. */
  pendingQuery: ShopQuery;
  isPending: boolean;
  /** Change part of the shop state and navigate to the matching URL. */
  apply: (patch: Partial<ShopQuery>, options?: ApplyOptions) => void;
}

const ShopNavigationContext = createContext<ShopNavigation | null>(null);

export function useShopNavigation(): ShopNavigation {
  const value = use(ShopNavigationContext);
  if (!value) throw new Error("useShopNavigation must be used inside <ShopNavigationProvider>");
  return value;
}

/**
 * Client-side navigation for the shop page. The URL stays the single source
 * of truth: every control just asks for a new URL. Navigations run inside a
 * transition, so the current results stay on screen (dimmed) while the next
 * ones load, instead of flashing back to the skeleton.
 */
export function ShopNavigationProvider({ query, children }: { query: ShopQuery; children: ReactNode }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [pendingQuery, setPendingQuery] = useOptimistic(query);
  const focusWhenDone = useRef(false);

  useEffect(() => {
    if (isPending || !focusWhenDone.current) return;
    focusWhenDone.current = false;
    document.getElementById(RESULTS_HEADING_ID)?.focus({ preventScroll: false });
  }, [isPending]);

  function apply(patch: Partial<ShopQuery>, options: ApplyOptions = {}) {
    const next = applyShopPatch(pendingQuery, patch);
    const href = shopHref(next);
    if (options.focusResults) focusWhenDone.current = true;
    startTransition(() => {
      setPendingQuery(next);
      const navigation = { scroll: options.scroll ?? false };
      if (options.history === "push") router.push(href, navigation);
      else router.replace(href, navigation);
    });
  }

  return <ShopNavigationContext value={{ query, pendingQuery, isPending, apply }}>{children}</ShopNavigationContext>;
}

/** Left click without modifier keys: the only kind of click we take over from the browser. */
function isPlainClick(event: MouseEvent<HTMLAnchorElement>) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

type ShopLinkProps = Omit<ComponentProps<typeof Link>, "href" | "replace" | "scroll"> &
  ApplyOptions & {
    /** The change this link makes, such as { page: 2 } or { category: null }. */
    patch: Partial<ShopQuery>;
  };

/**
 * A real link to another shop view (so it works without JavaScript, can be
 * opened in a new tab and can be copied), upgraded to share the shop's
 * loading state when clicked normally.
 */
export function ShopLink({
  patch,
  history = "replace",
  scroll = false,
  focusResults,
  onClick,
  ...props
}: ShopLinkProps) {
  const { query, apply } = useShopNavigation();
  return (
    <Link
      {...props}
      href={shopHref(query, patch)}
      replace={history === "replace"}
      scroll={scroll}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || !isPlainClick(event)) return;
        event.preventDefault();
        apply(patch, { history, scroll, focusResults });
      }}
    />
  );
}

/** Wraps the results so they dim, and say they are busy, while new ones load. */
export function ResultsRegion({ children, className }: { children: ReactNode; className?: string }) {
  const { isPending } = useShopNavigation();
  return (
    <div aria-busy={isPending} className={cn("transition-opacity duration-200", isPending && "opacity-55", className)}>
      {children}
    </div>
  );
}
