"use client";

import Link from "next/link";
import { TrashIcon } from "@phosphor-icons/react";
import { ProductVisual } from "@/components/cards/product-visual";
import { Chip } from "@/components/ui/chip";
import { MAX_QUANTITY_PER_LINE, quantityLimit } from "@/lib/cart/limits";
import { cartStore, type CartLine } from "@/lib/cart/store";
import { gradeDescription, gradeLabel, setLine } from "@/lib/catalog/describe";
import { cn, formatMoney } from "@/lib/utils";
import { QuantityStepper } from "./quantity-stepper";

interface CartLineRowProps {
  line: CartLine;
  /** "drawer" is the compact row in the slide-over; "page" is the roomier row on /cart. */
  variant: "drawer" | "page";
  /** Called when a link in the row is followed (the drawer closes itself). */
  onNavigate?: () => void;
  /** Called after the line is removed, so the parent can announce it and move focus. */
  onRemoved?: (line: CartLine) => void;
}

/** One listing in the cart: picture, name, quantity controls, line total and a remove button. */
export function CartLineRow({ line, variant, onNavigate, onRemoved }: CartLineRowProps) {
  const href = `/shop/${line.slug}`;
  const set = setLine(line);
  const grade = gradeLabel(line);
  const limit = Math.max(1, quantityLimit(line.maxQuantity));
  const atLimit = line.quantity >= limit;
  const page = variant === "page";

  function remove() {
    cartStore.remove(line.productId);
    onRemoved?.(line);
  }

  return (
    <li className={cn("flex gap-3", page ? "py-5 first:pt-0 last:pb-0 sm:gap-5" : "py-4 first:pt-1")}>
      <Link
        href={href}
        onClick={onNavigate}
        // The name next to the picture is the real link; this one is skipped by keyboard and screen readers.
        tabIndex={-1}
        aria-hidden="true"
        className={cn("shrink-0", page ? "w-20 sm:w-24" : "w-16")}
      >
        <ProductVisual
          product={{
            name: line.name,
            category: line.category,
            element: line.element,
            setName: line.setName,
            cardNumber: line.cardNumber,
            gradingCompany: line.gradingCompany,
            grade: line.grade,
            imageUrls: line.imageUrl ? [line.imageUrl] : [],
          }}
          sizes="96px"
          className="shadow-[2px_3px_0_0_rgb(18_59_59/0.25)]"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className={cn("font-display leading-tight font-semibold", page ? "text-[1.15rem]" : "text-[1.05rem]")}>
              <Link
                href={href}
                onClick={onNavigate}
                // Padding with a matching negative margin: a 44px tall touch target without moving the text.
                className="-my-[11px] inline-block rounded py-[11px] decoration-lagoon hover:underline"
              >
                {line.name}
              </Link>
            </p>
            {set ? <p className="mt-0.5 text-[0.92rem] leading-snug text-ink-soft">{set}</p> : null}
            {grade ? (
              <Chip tone={line.gradingCompany ? "caramel" : "aqua"} className="mt-1.5">
                <span aria-hidden="true">{grade}</span>
                <span className="visually-hidden">{gradeDescription(line)}</span>
              </Chip>
            ) : null}
          </div>
          <p className="tabular shrink-0 text-right font-bold">
            <span className="visually-hidden">Line total: </span>
            {formatMoney(line.priceCents * line.quantity, line.currency)}
            {line.quantity > 1 ? (
              <span className="block text-[0.85rem] font-normal text-ink-soft">
                {formatMoney(line.priceCents, line.currency)} each
              </span>
            ) : null}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {limit > 1 ? (
              <QuantityStepper
                itemName={line.name}
                value={line.quantity}
                max={limit}
                onChange={(next) => cartStore.setQuantity(line.productId, next)}
              />
            ) : (
              <p className="text-[0.92rem] text-ink-soft">Quantity: 1 (the last one we have)</p>
            )}
            {limit > 1 && atLimit ? (
              <p className="text-[0.88rem] text-ink-soft">
                {limit === MAX_QUANTITY_PER_LINE && line.maxQuantity > limit
                  ? `${limit} is the most per order`
                  : `That is all ${limit} we have`}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={remove}
            // ml-auto keeps the button on the right-hand edge even when it wraps onto its own row.
            className="-mr-2 ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[0.95rem] font-semibold text-ink underline decoration-2 underline-offset-4 hover:bg-berry-soft hover:text-berry"
          >
            <TrashIcon size={18} weight="bold" aria-hidden="true" />
            Remove<span className="visually-hidden"> {line.name}</span>
          </button>
        </div>
      </div>
    </li>
  );
}
