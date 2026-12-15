import Link from "next/link";
import { UserCircleIcon } from "@phosphor-icons/react/dist/ssr";
import { capClass } from "@/components/ui/button";

/**
 * Header link to the account area. Placeholder: the auth feature replaces
 * this with a signed-in aware control.
 */
export function AccountButton() {
  return (
    <Link href="/account" aria-label="Your account" className={capClass({ tone: "paper", size: "sm", iconOnly: true })}>
      <UserCircleIcon size={24} weight="fill" aria-hidden="true" />
    </Link>
  );
}
