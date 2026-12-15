"use client";

import { Button, ButtonLink } from "@/components/ui/button";

/**
 * Shown when the shop or a product page could not be loaded, for example
 * when the database is briefly unreachable. Must be a Client Component.
 */
export default function ShopError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="shell py-16 sm:py-24">
      <div role="alert" className="sticker mx-auto flex max-w-xl flex-col items-center px-6 py-12 text-center">
        <h1 className="display-md">The shop did not load</h1>
        <p className="mt-3 max-w-[40ch] text-ink-soft">
          Something went wrong on our side while fetching the listings. Your cart is safe. Please try again in a moment.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button tone="lagoon" onClick={() => retry()}>
            Try again
          </Button>
          <ButtonLink href="/" tone="paper">
            Go to the home page
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
