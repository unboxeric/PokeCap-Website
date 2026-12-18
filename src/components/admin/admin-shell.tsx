import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { ArrowSquareOutIcon, FlaskIcon } from "@phosphor-icons/react/dist/ssr";
import { capClass } from "@/components/ui/button";
import { glassClass } from "@/components/ui/glass";
import { AdminNav, AdminNavStatic } from "./admin-nav";

interface AdminShellProps {
  /** True in the local development preview: shows the "sample data" banner. */
  preview: boolean;
  /** The sign-out control. Passed in by the layout only when Clerk is configured. */
  signOut?: ReactNode;
  children: ReactNode;
}

/**
 * The frame around every admin page: the section links down the side (across
 * the top on a phone), the way back to the public site, and the page itself.
 * Denser and calmer than the public pages, with the same colours and fonts.
 */
export function AdminShell({ preview, signOut, children }: AdminShellProps) {
  return (
    <div className="shell pt-5 pb-12 sm:pt-7">
      {preview ? (
        <p role="note" className="mb-5 flex gap-3 rounded-2xl border-2 border-caramel-deep bg-butter px-4 py-3">
          <FlaskIcon aria-hidden="true" weight="fill" className="mt-0.5 size-6 shrink-0 text-caramel-deep" />
          <span>
            <strong>Preview with sample data.</strong> This is the admin area on a development machine. Sign-in is
            switched off here, every row is made up, and nothing you change is saved.
          </span>
        </p>
      ) : null}

      {/*
        Calm Liquid Glass panels over a soft wash of colour, like the public site.
        Text that sits straight on the wash, outside any panel (page descriptions, the
        line under a section heading, "1 to 20 of 30"), is text-ink: over the lagoon
        part of the wash, text-ink-soft can fall below 4.5:1. Inside a panel, ink-soft is fine.
      */}
      <div className="glass-stage glass-stage-cool grid grid-cols-1 gap-x-8 gap-y-5 lg:grid-cols-[13.5rem_minmax(0,1fr)]">
        <div className={`p-4 lg:sticky lg:top-24 lg:self-start ${glassClass("panel")} sticker-flat`}>
          <p className="font-display text-[1.15rem] leading-tight font-semibold">PokeCap admin</p>
          <nav aria-label="Admin" className="mt-3">
            {/* The current section is only known once the address is; until then the same links show unmarked. */}
            <Suspense fallback={<AdminNavStatic />}>
              <AdminNav />
            </Suspense>
          </nav>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t-2 border-pine/15 pt-4">
            <Link href="/" className={capClass({ tone: "paper", size: "sm" })}>
              <ArrowSquareOutIcon aria-hidden="true" weight="bold" className="size-4" />
              Back to the site
            </Link>
            {signOut}
          </div>
        </div>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}

/** A quiet placeholder while a page's data is on its way. */
export function AdminLoading({ label = "Loading" }: { label?: string }) {
  return (
    <div
      role="status"
      className="flex min-h-40 items-center justify-center rounded-[1.125rem] border-2 border-dashed border-pine/30 bg-paper/60 p-6 text-ink-soft"
    >
      {label}…
    </div>
  );
}
