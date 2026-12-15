import { UserCircleDashedIcon } from "@phosphor-icons/react/dist/ssr";
import { ButtonLink } from "@/components/ui/button";

/**
 * Shown in place of the sign-in and sign-up forms while Clerk has no keys
 * (demo mode). It says plainly that accounts are not available, and points
 * back to the parts of the site that work without one.
 */
export function AccountsOffNotice() {
  return (
    <div className="shell py-12 sm:py-16">
      <div className="sticker mx-auto max-w-2xl p-7 sm:p-10">
        <UserCircleDashedIcon aria-hidden="true" weight="duotone" className="size-12 text-teal-deep" />
        <h1 className="display-md mt-4">Accounts are not switched on yet</h1>
        <p className="lede mt-4">
          Signing in and creating an account are not set up on this site yet, so there is nothing to sign in to.
        </p>
        <p className="mt-4">
          You do not need an account to look around. You can browse the shop and fill a cart, and the cart stays on
          this device.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink href="/shop" tone="lagoon">
            Back to the shop
          </ButtonLink>
          <ButtonLink href="/contact" tone="paper">
            Contact us
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
