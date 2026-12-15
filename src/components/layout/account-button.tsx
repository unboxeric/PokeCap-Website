import Link from "next/link";
import { UserCircleIcon } from "@phosphor-icons/react/dist/ssr";
import { AccountLink } from "@/components/account/account-link";
import { capClass } from "@/components/ui/button";
import { SIGN_IN_PATH } from "@/lib/account/nav";
import { features } from "@/lib/env";

/**
 * Header link for accounts: "Sign in" for visitors, "Your account" once
 * signed in.
 *
 * It sits in the root layout, which is prerendered, so it must not read the
 * request on the server. Without Clerk (demo mode) it is a plain link to the
 * sign-in page, which explains that accounts are not switched on. With Clerk,
 * a small Client Component works out who is signed in inside the browser.
 */
export function AccountButton() {
  if (!features.clerk) {
    return (
      <Link href={SIGN_IN_PATH} aria-label="Sign in" className={capClass({ tone: "paper", size: "sm", iconOnly: true })}>
        <UserCircleIcon size={24} weight="regular" aria-hidden="true" />
      </Link>
    );
  }
  return <AccountLink />;
}
