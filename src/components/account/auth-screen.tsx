import type { ReactNode } from "react";
import { ClerkFailed, ClerkLoading } from "@clerk/nextjs";
import { siteConfig } from "@/config/site";

/**
 * The frame around Clerk's sign-in and sign-up forms.
 *
 * ONLY render this where Clerk is configured: the two status components
 * below need Clerk's provider.
 *
 * Clerk's form draws its own heading once it has loaded. Until then (and if
 * it cannot load at all, for example behind a strict content blocker) these
 * messages make sure the page is never blank.
 */
export function AuthScreen({ what, children }: { what: "sign-in" | "sign-up"; children: ReactNode }) {
  return (
    <div className="shell flex flex-col items-center py-10 sm:py-14">
      <ClerkLoading>
        <AuthLoading what={what} />
      </ClerkLoading>
      <ClerkFailed>
        <div role="alert" className="sticker max-w-md p-6 text-center">
          <p className="display-sm">The {what} form could not load</p>
          <p className="mt-2">
            Please check your connection and reload the page. If it keeps happening, email us at{" "}
            <a className="link [overflow-wrap:anywhere]" href={`mailto:${siteConfig.contact.email}`}>
              {siteConfig.contact.email}
            </a>
            .
          </p>
        </div>
      </ClerkFailed>
      {children}
    </div>
  );
}

/** A quiet placeholder with the same footprint as the form, so the page does not jump. */
export function AuthLoading({ what }: { what: "sign-in" | "sign-up" }) {
  return (
    <div role="status" className="sticker flex min-h-64 w-full max-w-md items-center justify-center p-6 text-ink-soft">
      Loading the {what} form…
    </div>
  );
}
