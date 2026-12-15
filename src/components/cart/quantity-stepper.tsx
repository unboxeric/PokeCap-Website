"use client";

import { useState } from "react";
import { MinusIcon, PlusIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

interface QuantityStepperProps {
  /** What is being counted, for screen readers: "Charizard ex". */
  itemName: string;
  value: number;
  min?: number;
  max: number;
  onChange: (next: number) => void;
  className?: string;
}

const buttonClass =
  "grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-aqua aria-disabled:cursor-not-allowed aria-disabled:text-ink-soft/60 aria-disabled:hover:bg-transparent";

/**
 * Minus / number / plus control. The buttons use aria-disabled (not the
 * disabled attribute) at either end so keyboard focus stays where it is, and
 * each change is announced to screen readers.
 */
export function QuantityStepper({ itemName, value, min = 1, max, onChange, className }: QuantityStepperProps) {
  const [announcement, setAnnouncement] = useState("");
  const atMin = value <= min;
  const atMax = value >= max;

  function step(delta: number) {
    const next = Math.min(max, Math.max(min, value + delta));
    if (next === value) {
      setAnnouncement(delta > 0 ? `${value} is the most you can add.` : `${value} is the lowest quantity.`);
      return;
    }
    onChange(next);
    setAnnouncement(`Quantity ${next}`);
  }

  return (
    <div
      role="group"
      aria-label={`Quantity of ${itemName}`}
      className={cn("border-pine bg-paper inline-flex items-center rounded-full border-[2.5px]", className)}
    >
      <button
        type="button"
        className={buttonClass}
        aria-label="Decrease quantity"
        aria-disabled={atMin}
        onClick={() => step(-1)}
      >
        <MinusIcon size={18} weight="bold" aria-hidden="true" />
      </button>
      <span className="tabular font-display min-w-[2ch] text-center text-[1.05rem] font-semibold">
        <span className="visually-hidden">Quantity: </span>
        {value}
      </span>
      <button
        type="button"
        className={buttonClass}
        aria-label="Increase quantity"
        aria-disabled={atMax}
        onClick={() => step(1)}
      >
        <PlusIcon size={18} weight="bold" aria-hidden="true" />
      </button>
      <span role="status" className="visually-hidden">
        {announcement}
      </span>
    </div>
  );
}
