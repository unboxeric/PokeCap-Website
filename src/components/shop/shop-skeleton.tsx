import { cn } from "@/lib/utils";

const bar = "rounded-full bg-pine/15";

function CardPlaceholder() {
  return (
    <div className="flex flex-col">
      <div className="rounded-[1.4rem] border-2 border-pine/20 bg-white/55 p-3 sm:p-4">
        <div className="tcg-card bg-pine/10" />
      </div>
      <div className="mt-3 flex flex-col gap-2 px-1">
        <div className={cn(bar, "h-5 w-4/5")} />
        <div className={cn(bar, "h-4 w-3/5")} />
        <div className={cn(bar, "mt-1 h-8 w-24")} />
      </div>
    </div>
  );
}

/** Grid of blank binder pockets, the same shape as the real results. */
export function ResultsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:gap-x-6">
      {Array.from({ length: count }, (_, index) => (
        <CardPlaceholder key={index} />
      ))}
    </div>
  );
}

/**
 * Stand-in for the shop while the listings load. It mirrors the real layout
 * (toolbar, filters, grid) so nothing jumps when the content arrives. Screen
 * readers hear one short message instead of a pile of empty boxes.
 */
export function ShopSkeleton() {
  return (
    <div role="status">
      <span className="visually-hidden">Loading the listings</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <div className={cn(bar, "mb-2 h-4 w-16")} />
            <div className="h-12 rounded-[0.95rem] border-[length:var(--outline-width)] border-pine/25 bg-white/60" />
          </div>
          <div className="sm:w-56">
            <div className={cn(bar, "mb-2 h-4 w-16")} />
            <div className="h-12 rounded-[0.95rem] border-[length:var(--outline-width)] border-pine/25 bg-white/60" />
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10">
          <div>
            <div className="h-12 rounded-full border-[length:var(--outline-width)] border-pine/25 bg-white/60 sm:w-56 lg:hidden" />
            <div className="hidden h-[34rem] rounded-[var(--radius-sticker)] border-[length:var(--outline-width)] border-pine/25 bg-white/60 lg:block" />
          </div>
          <div>
            <div className={cn(bar, "h-8 w-48")} />
            <div className={cn(bar, "mt-3 mb-6 h-4 w-32")} />
            <ResultsSkeleton />
          </div>
        </div>
      </div>
    </div>
  );
}
