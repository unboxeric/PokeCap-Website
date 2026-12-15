import { UserCircleDashedIcon } from "@phosphor-icons/react/dist/ssr";
import { ButtonLink } from "@/components/ui/button";

/**
 * Shown in place of the sign-in form while Clerk has no keys (demo mode).
 * Sign-in is only for the people who run PokeCap, so this also tells a
 * visitor who landed here by accident that they do not need it.
 */
export function SignInOffNotice() {
  return (
    <div className="shell py-12 sm:py-16">
      <div className="sticker mx-auto max-w-2xl p-7 sm:p-10">
        <UserCircleDashedIcon aria-hidden="true" weight="duotone" className="text-teal-deep size-12" />
        <h1 className="display-md mt-4">Sign-in is not switched on yet</h1>
        <p className="lede mt-4">
          This page is for the people who run PokeCap. You do not need an account to sell us your cards or send a message.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <ButtonLink href="/" tone="lagoon">
            Back to the home page
          </ButtonLink>
          <ButtonLink href="/contact" tone="paper">
            Contact us
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
