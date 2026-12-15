import { siteConfig } from "@/config/site";
import { cn, formatMoney } from "@/lib/utils";

interface PriceProps {
  amountCents: number;
  currency?: string;
  /** Optional earlier price, shown struck through with a screen-reader label. */
  compareAtCents?: number | null;
  /** "tag" draws the die-cut sticker; "plain" is inline text for tables and totals. */
  variant?: "tag" | "plain";
  className?: string;
}

export function Price({ amountCents, currency = siteConfig.commerce.currency, compareAtCents, variant = "tag", className }: PriceProps) {
  const wasHigher = typeof compareAtCents === "number" && compareAtCents > amountCents;
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 gap-y-1", className)}>
      <span className={variant === "tag" ? "price-tag" : "tabular font-bold"}>
        <span className="visually-hidden">Price: </span>
        {formatMoney(amountCents, currency)}
      </span>
      {wasHigher ? (
        <s className="tabular text-ink-soft text-sm">
          <span className="visually-hidden">Was </span>
          {formatMoney(compareAtCents, currency)}
        </s>
      ) : null}
    </span>
  );
}
