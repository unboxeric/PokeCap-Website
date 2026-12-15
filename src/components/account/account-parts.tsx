import type { ReactNode } from "react";
import { InfoIcon } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import { AccountNav } from "./account-nav";

/** Small pieces every page of the account area shares. */

/**
 * The frame of the account area: section navigation beside (or, on a phone,
 * above) the page. `signOut` is the sign-out control, passed in so this frame
 * itself never touches Clerk.
 */
export function AccountShell({ signOut, children }: { signOut?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
      <div className="sticker bg-white/85 p-2.5 lg:sticky lg:top-24">
        <AccountNav />
        {signOut ? <div className="mt-2.5 border-t-2 border-dashed border-pine/25 px-1.5 pt-3 pb-1">{signOut}</div> : null}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Page title, with an optional sentence under it. Every account page has exactly one. */
export function AccountHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-7">
      <h1 className="display-md">{title}</h1>
      {children ? <p className="lede mt-3">{children}</p> : null}
    </header>
  );
}

/** A titled panel. `headingId` ties the heading to the section for screen readers. */
export function AccountPanel({
  heading,
  headingId,
  action,
  className,
  children,
}: {
  heading: string;
  headingId: string;
  /** A link shown beside the heading, such as "See all orders". */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={headingId} className={cn("sticker p-5 sm:p-7", className)}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={headingId} className="display-sm">
          {heading}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Shown while a page's data is on its way. Announced politely to screen readers. */
export function AccountLoading({ label, className }: { label: string; className?: string }) {
  return (
    <div role="status" className={cn("sticker sticker-flat border-dashed bg-white/60 p-7 text-ink-soft", className)}>
      {label}…
    </div>
  );
}

/** "Nothing here yet", with room for a next step. */
export function AccountEmpty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-pine/40 bg-white/60 px-5 py-8 text-center">
      <p className="display-sm">{title}</p>
      {children ? <div className="mx-auto mt-2 flex max-w-[46ch] flex-col items-center gap-4 text-ink-soft">{children}</div> : null}
    </div>
  );
}

/**
 * Shown when sign-in works but the database is not connected, so there is
 * nothing to load. Says so plainly instead of showing an empty list that
 * would look like "you have no orders".
 */
export function DatabaseOffNotice({ what }: { what: string }) {
  return (
    <p role="note" className="flex gap-3 rounded-2xl border-2 border-caramel-deep bg-butter p-4">
      <InfoIcon aria-hidden="true" weight="fill" className="mt-0.5 size-6 shrink-0 text-caramel-deep" />
      <span className="min-w-0">
        <strong>{what} cannot be shown yet.</strong> You are signed in, but the shop&apos;s database is not connected,
        so there is nothing to load.
      </span>
    </p>
  );
}
