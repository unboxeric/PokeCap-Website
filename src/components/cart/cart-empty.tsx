import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Friendly "nothing here yet" picture and message: three empty card sleeves, fanned out. */
export function CartEmpty({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center px-4 text-center", className)}>
      <div aria-hidden="true" className="relative mb-6 h-32 w-40">
        {[-14, 0, 14].map((tilt) => (
          <div
            key={tilt}
            className="absolute top-2 left-1/2 aspect-[63/88] w-[4.5rem] origin-bottom rounded-[0.5rem] border-[2.5px] border-dashed border-pine/45 bg-white/60"
            style={{ transform: `translateX(-50%) rotate(${tilt}deg) translateX(${tilt * 1.6}px)` }}
          />
        ))}
      </div>
      <p className="display-sm">Your cart is empty</p>
      <p className="mt-2 max-w-[32ch] text-ink-soft">Cards you add will wait here while you keep looking around.</p>
      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  );
}
