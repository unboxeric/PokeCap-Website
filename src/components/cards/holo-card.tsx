"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface HoloCardProps {
  children: ReactNode;
  className?: string;
  /** Multiplier for the tilt angle. 0 keeps the card flat but still moves the foil. */
  tilt?: number;
  /** Slowly sweep the foil while nobody is pointing at the card. */
  idle?: boolean;
}

/**
 * Wraps a card with a holographic foil that follows the pointer, plus a gentle
 * 3D tilt. Pointer updates are written straight to CSS custom properties inside
 * requestAnimationFrame, so moving the mouse never re-renders React.
 *
 * The effect is decoration only. Reduced-motion users keep a flat card (see
 * globals.css) and nothing here is needed to read or operate the content.
 */
export function HoloCard({ children, className, tilt = 1, idle = false }: HoloCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    const element = ref.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));

    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      element.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      element.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      element.style.setProperty("--rx", `${((0.5 - y) * 16 * tilt).toFixed(2)}deg`);
      element.style.setProperty("--ry", `${((x - 0.5) * 20 * tilt).toFixed(2)}deg`);
      element.dataset.active = "true";
      if (idle) element.dataset.idle = "false";
    });
  }

  function handleLeave() {
    const element = ref.current;
    if (!element) return;
    cancelAnimationFrame(frame.current);
    element.style.setProperty("--rx", "0deg");
    element.style.setProperty("--ry", "0deg");
    element.dataset.active = "false";
    if (idle) element.dataset.idle = "true";
  }

  return (
    <div
      ref={ref}
      className={cn("holo rounded-[var(--radius-card)]", className)}
      data-active="false"
      data-idle={idle ? "true" : undefined}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onPointerCancel={handleLeave}
    >
      {children}
      <span className="holo-foil" aria-hidden="true" />
      <span className="holo-glare" aria-hidden="true" />
    </div>
  );
}
