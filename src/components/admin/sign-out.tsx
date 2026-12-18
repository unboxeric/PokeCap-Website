import { SignOutButton } from "@clerk/nextjs";
import { SignOutIcon } from "@phosphor-icons/react/dist/ssr";
import { capClass } from "@/components/ui/button";

/**
 * Signs the owner out and returns them to the home page.
 *
 * ONLY render this inside ClerkBoundary and behind `features.clerk`: Clerk's
 * components throw without its provider.
 */
export function SignOut() {
  return (
    <SignOutButton redirectUrl="/">
      <button type="button" className={capClass({ tone: "paper", size: "sm" })}>
        <SignOutIcon aria-hidden="true" weight="bold" className="size-4" />
        Sign out
      </button>
    </SignOutButton>
  );
}
