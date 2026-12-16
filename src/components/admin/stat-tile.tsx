import Link from "next/link";
import type { Icon } from "@phosphor-icons/react";
import { formatCount } from "@/lib/admin/format";
import { cn } from "@/lib/utils";

interface StatTileProps {
  /** What is being counted, in sentence case. */
  label: string;
  value: number;
  /** A short line under the number, such as what to do about it. */
  note?: string;
  icon: Icon;
  /** Where the tile leads. The whole tile is the link. */
  href: string;
  /** Draws the tile in butter when there is something waiting. Words still say so. */
  highlight?: boolean;
}

/** One headline number on the overview. */
export function StatTile({ label, value, note, icon: TileIcon, href, highlight = false }: StatTileProps) {
  return (
    <Link
      href={href}
      className={cn(
        "glass glass-tile group flex h-full flex-col rounded-[1.125rem] border-2 border-pine p-4 text-ink no-underline shadow-sticker-sm",
        // Waiting work gets a butter-tinted pane; the words say so too.
        highlight && "[--glass-tint:color-mix(in_oklab,var(--color-butter)_80%,transparent)]",
      )}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="text-[0.95rem] leading-snug font-bold">{label}</span>
        <TileIcon aria-hidden="true" weight="duotone" className="size-6 shrink-0 text-teal-deep" />
      </span>
      <span className="mt-2 font-display text-[2.1rem] leading-none font-bold">{formatCount(value)}</span>
      {note ? <span className="mt-2 text-[0.9rem] leading-snug text-ink-soft">{note}</span> : null}
    </Link>
  );
}
