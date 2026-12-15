import { ButtonLink } from "@/components/ui/button";

/** Shown for an order address that does not match one of the signed-in customer's orders. */
export default function AccountNotFound() {
  return (
    <div className="sticker p-7 sm:p-10">
      <h1 className="display-md">We could not find that</h1>
      <p className="lede mt-4">
        There is no order at this address on your account. The link may be incomplete, or the order may belong to a
        different account.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <ButtonLink href="/account/orders" tone="lagoon">
          See your orders
        </ButtonLink>
        <ButtonLink href="/account" tone="paper">
          Account overview
        </ButtonLink>
      </div>
    </div>
  );
}
