"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface HoloCardProps {
  children: ReactNode;
  className?: string;
  /** Multiplier for the tilt angle. 0 keeps the card flat but still moves the foil. */
  tilt?: number;
  /** Let a soft sheen glide across the card now and then while it is on screen. */
  idle?: boolean;
}

/*
 * One IntersectionObserver for every idle card on the page, rather than one
 * each. It only flips data-inview, and the CSS starts or stops the sheen, so a
 * card that has scrolled away costs nothing at all.
 */
let sheenObserver: IntersectionObserver | null = null;

function watchInView(element: HTMLElement): () => void {
  if (typeof IntersectionObserver === "undefined") {
    element.dataset.inview = "true";
    return () => {};
  }
  sheenObserver ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        (entry.target as HTMLElement).dataset.inview = entry.isIntersecting ? "true" : "false";
      }
    },
    // Start a little before the card scrolls in, so the sheen is already moving.
    { rootMargin: "120px 0px" },
  );
  sheenObserver.observe(element);
  return () => sheenObserver?.unobserve(element);
}

/**
 * Wraps a card with a holographic foil that follows the pointer, plus a gentle
 * 3D tilt. Pointer updates are written straight to CSS custom properties inside
 * requestAnimationFrame, so moving the mouse never re-renders React.
 *
 * The costly blended foil (see `.holo` in globals.css) is drawn only on the
 * card being pointed at, pressed or keyboard-focused. A resting card is a
 * plain card, and an `idle` card gets a cheap sheen only while it is in view.
 *
 * The effect is decoration only. Reduced-motion users keep a flat card with a
 * still highlight (see globals.css) and nothing here is needed to read or
 * operate the content.
 */
export function HoloCard({ children, className, tilt = 1, idle = false }: HoloCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  useEffect(() => {
    const element = ref.current;
    if (!idle || !element) return;
    return watchInView(element);
  }, [idle]);

  /** At most once a frame: one layout read, then the writes. */
  function update() {
    frame.current = 0;
    const element = ref.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = Math.min(1, Math.max(0, (pointer.current.x - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (pointer.current.y - rect.top) / rect.height));
    element.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    element.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
    element.style.setProperty("--rx", `${((0.5 - y) * 16 * tilt).toFixed(2)}deg`);
    element.style.setProperty("--ry", `${((x - 0.5) * 20 * tilt).toFixed(2)}deg`);
    element.dataset.active = "true";
  }

  function follow(event: PointerEvent<HTMLDivElement>) {
    pointer.current = { x: event.clientX, y: event.clientY };
    if (frame.current === 0) frame.current = requestAnimationFrame(update);
  }

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    // A finger moving over a card is scrolling the page: leave the foil off,
    // so the scroll stays smooth. Pressing a card still shows it (below).
    if (event.pointerType === "touch") return;
    follow(event);
  }

  function handleDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") follow(event);
  }

  function handleLeave() {
    const element = ref.current;
    if (!element) return;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    element.style.setProperty("--rx", "0deg");
    element.style.setProperty("--ry", "0deg");
    element.dataset.active = "false";
  }

  function handleUp(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") handleLeave();
  }

  return (
    <div
      ref={ref}
      className={cn("holo rounded-[var(--radius-card)]", className)}
      data-active="false"
      data-idle={idle ? "true" : undefined}
      onPointerMove={handleMove}
      onPointerDown={handleDown}
      onPointerUp={handleUp}
      onPointerLeave={handleLeave}
      onPointerCancel={handleLeave}
    >
      {children}
      <span className="holo-foil" aria-hidden="true" />
      <span className="holo-glare" aria-hidden="true" />
    </div>
  );
}
