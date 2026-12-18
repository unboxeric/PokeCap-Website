import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A list of "label: answer" facts on a detail page. */
export function DetailList({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cn("flex flex-col divide-y divide-pine/15", className)}>{children}</dl>;
}

/**
 * One fact. The answer is laid out to survive anything a visitor typed: long
 * words wrap, and line breaks are kept when `multiline` is set. Pass visitor
 * text as a plain string child; it is never treated as HTML.
 */
export function Detail({
  label,
  multiline = false,
  children,
}: {
  label: string;
  multiline?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-0.5 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[11rem_minmax(0,1fr)]">
      <dt className="text-[0.92rem] font-bold text-ink-soft">{label}</dt>
      <dd className={cn("min-w-0 [overflow-wrap:anywhere]", multiline && "whitespace-pre-line")}>{children}</dd>
    </div>
  );
}
