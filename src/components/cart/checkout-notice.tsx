import { InfoIcon } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

/** Shown wherever the checkout button is, while the shop is not taking payments. */
export function CheckoutClosedNotice({ id, className }: { id?: string; className?: string }) {
  return (
    <p
      id={id}
      className={cn(
        "flex items-start gap-2.5 rounded-2xl border-2 border-cocoa bg-butter px-3.5 py-3 text-[0.95rem] leading-snug",
        className,
      )}
    >
      <InfoIcon size={22} weight="fill" aria-hidden="true" className="mt-px shrink-0" />
      <span>
        <strong>Checkout is not open yet.</strong> This shop is in preview: you can browse and fill a cart, but no
        payment can be taken.
      </span>
    </p>
  );
}
