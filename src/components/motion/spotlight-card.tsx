"use client";

/*
 * SpotlightCard: a panel with a soft patch of light that follows the pointer.
 *
 * Adapted from React Bits (https://reactbits.dev),
 * src/ts-tailwind/Components/SpotlightCard/SpotlightCard.tsx.
 * Copyright (c) 2026 David Haz. Licensed under "MIT + Commons Clause License
 * Condition v1.0": free to use, copy and modify as part of an application or
 * website, provided this notice is kept; the components themselves may not be
 * sold, sublicensed or redistributed (alone, in a bundle or as a port).
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
 *
 * Adapted for PokeCap:
 * - Cut down to the light itself: the dark and light themes, the beam shape,
 *   the border glow, the film grain, the press "flare" and the drifting
 *   ambient mode were removed.
 * - It has no surface of its own. Add `sticker` (or any background) with
 *   `className`; the light is drawn above that background and under the
 *   content, in a PokeCap token colour.
 * - It listens on its own element instead of the whole window.
 * - Touch input is ignored (there is no hover to follow).
 * - Under reduced motion the light jumps to the pointer and switches on and
 *   off without easing (as in the original). It only ever moves under the
 *   visitor's own pointer.
 * - As in the original, when something inside takes keyboard focus the light
 *   moves to it.
 * - It can render a list item (`as="li"`).
 *
 * The light is decoration: it is hidden from screen readers and nothing
 * depends on seeing it.
 */
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface SpotlightCardProps {
  children: ReactNode;
  as?: "div" | "li";
  /** Any CSS colour. Use a token, for example "var(--color-butter)". */
  spotlightColor?: string;
  /** Radius of the light in pixels. */
  spotlightSize?: number;
  /** 0 to 1: how strong the light is at its centre. */
  intensity?: number;
  className?: string;
  style?: CSSProperties;
}

export function SpotlightCard({
  children,
  as: Tag = "div",
  spotlightColor = "var(--color-butter)",
  spotlightSize = 220,
  intensity = 0.9,
  className,
  style,
}: SpotlightCardProps) {
  const rootRef = useRef<HTMLElement>(null);
  const lightRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const light = lightRef.current;
    if (!root || !light) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const state = { x: 0, y: 0, tx: 0, ty: 0, presence: 0, target: 0 };
    let frame = 0;
    let last = 0;

    const paint = () => {
      light.style.setProperty("--spot-x", `${state.x.toFixed(1)}px`);
      light.style.setProperty("--spot-y", `${state.y.toFixed(1)}px`);
      light.style.opacity = (state.presence * intensity).toFixed(3);
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      // Start where the pointer came in, so the light does not sweep across from a corner.
      if (state.presence < 0.02 && state.target > 0) {
        state.x = state.tx;
        state.y = state.ty;
      }
      const follow = reduce.matches ? 1 : 1 - Math.exp(-dt / 0.08);
      const fade = reduce.matches ? 1 : 1 - Math.exp(-dt / (state.target > state.presence ? 0.1 : 0.3));
      state.x += (state.tx - state.x) * follow;
      state.y += (state.ty - state.y) * follow;
      state.presence += (state.target - state.presence) * fade;
      if (Math.abs(state.target - state.presence) < 0.004) state.presence = state.target;
      paint();
      const moving = Math.abs(state.tx - state.x) > 0.2 || Math.abs(state.ty - state.y) > 0.2;
      if (moving || state.presence !== state.target) frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const aim = (clientX: number, clientY: number) => {
      const rect = root.getBoundingClientRect();
      state.tx = clientX - rect.left;
      state.ty = clientY - rect.top;
      state.target = 1;
      wake();
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      aim(event.clientX, event.clientY);
    };
    const onLeave = () => {
      state.target = 0;
      wake();
    };
    const onFocusIn = (event: FocusEvent) => {
      if (!(event.target instanceof Element) || !event.target.matches(":focus-visible")) return;
      const box = event.target.getBoundingClientRect();
      aim(box.left + box.width / 2, box.top + box.height / 2);
    };
    const onFocusOut = (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return;
      onLeave();
    };

    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("focusin", onFocusIn);
    root.addEventListener("focusout", onFocusOut);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("focusin", onFocusIn);
      root.removeEventListener("focusout", onFocusOut);
    };
  }, [intensity]);

  return (
    <Tag
      ref={rootRef as React.RefObject<HTMLDivElement & HTMLLIElement>}
      // "isolate" keeps the light (z-index -1) above this element's own background.
      className={cn("relative isolate overflow-hidden", className)}
      style={style}
    >
      <span
        ref={lightRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] opacity-0 [background:radial-gradient(circle_var(--spot-size)_at_var(--spot-x,50%)_var(--spot-y,50%),var(--spot-color),transparent_72%)] forced-colors:hidden"
        style={{ "--spot-size": `${Math.max(20, spotlightSize)}px`, "--spot-color": spotlightColor } as CSSProperties}
      />
      {children}
    </Tag>
  );
}
