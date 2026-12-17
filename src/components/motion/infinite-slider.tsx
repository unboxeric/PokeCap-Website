"use client";

/*
 * InfiniteSlider: a row of items that drifts sideways in an endless loop,
 * with a pause button.
 *
 * Adapted from Motion Primitives (https://motion-primitives.com),
 * components/core/infinite-slider.tsx. MIT License, Copyright (c) 2024 ibelick.
 *
 * Adapted for PokeCap:
 * - It can really pause. The original could only slow down on hover. This one
 *   stops while the pointer is over it, while anything in it has keyboard
 *   focus, and for good when the visitor presses the visible pause button
 *   (moving content that lasts longer than five seconds must have one: WCAG 2.2.2).
 * - It only runs while it is on screen. Scrolled away or paused, the animation
 *   is stopped outright, so it costs nothing, and it carries on from the same
 *   place when it starts again. (Motion's pause() would hold the tape still
 *   but keep its frame loop running on every frame.)
 * - The items are read out once. The original renders its children twice in
 *   plain view of screen readers; here the copies are `aria-hidden` and `inert`.
 * - Under reduced motion nothing moves: the copies and the pause button are
 *   hidden and the one real list wraps onto as many lines as it needs.
 * - It measures itself with a ResizeObserver (the original needs the
 *   react-use-measure package) and adds enough copies to fill wide screens.
 * - Horizontal only; the vertical mode and `speedOnHover` were removed.
 *
 * Pass <li> elements as children: each copy is rendered as a <ul>.
 */
import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface InfiniteSliderProps {
  /** <li> elements. */
  children: ReactNode;
  /** Space between items, in pixels. */
  gap?: number;
  /** Pixels per second. */
  speed?: number;
  /** Drift to the right instead of the left. */
  reverse?: boolean;
  /** What the pause button controls, for its label: "Pause {controlsLabel}". */
  controlsLabel?: string;
  /** Id of the element that names the list, if there is one. */
  labelledBy?: string;
  className?: string;
  /** Classes for the clipped strip the items move through, for example soft faded ends. */
  viewportClassName?: string;
  /** Classes for the pause button, for example to recolour it. */
  buttonClassName?: string;
}

export function InfiniteSlider({
  children,
  gap = 16,
  speed = 40,
  reverse = false,
  controlsLabel = "the moving list",
  labelledBy,
  className,
  viewportClassName,
  buttonClassName,
}: InfiniteSliderProps) {
  const reduceMotion = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLUListElement>(null);
  const translation = useMotionValue(0);

  const [size, setSize] = useState({ item: 0, viewport: 0 });
  const [stopped, setStopped] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  // Assumed on screen until the browser says otherwise, so it still moves where IntersectionObserver is missing.
  const [onScreen, setOnScreen] = useState(true);
  const paused = stopped || hovering || focused;

  // Enough copies to cover the visible width once the first one has slid out of view.
  const copies = size.item > 0 ? Math.min(8, Math.ceil(size.viewport / (size.item + gap)) + 1) : 1;

  useEffect(() => {
    const viewport = viewportRef.current;
    const first = firstRef.current;
    if (!viewport || !first || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const next = { item: first.offsetWidth, viewport: viewport.offsetWidth };
      setSize((current) => (current.item === next.item && current.viewport === next.viewport ? current : next));
    });
    observer.observe(viewport);
    observer.observe(first);
    return () => observer.disconnect();
  }, []);

  // Watch whether the strip is on screen at all.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (entry) setOnScreen(entry.isIntersecting);
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (reduceMotion || size.item === 0) {
      translation.set(0);
      return;
    }
    // Paused or off screen: no animation at all (see the note at the top of the file).
    if (paused || !onScreen) return;

    const distance = size.item + gap;
    const from = reverse ? -distance : 0;
    const to = reverse ? 0 : -distance;
    const duration = distance / Math.max(1, speed);
    // How far along the loop the tape is now (0 to 1), so it carries on from there instead of jumping back.
    const progress = Math.min(1, Math.max(0, (translation.get() - from) / (to - from)));
    const playback = animate(translation, [from, to], {
      ease: "linear",
      duration,
      repeat: Infinity,
      repeatType: "loop",
    });
    playback.time = progress * duration;
    // stop(), unlike pause(), also ends Motion's frame loop. The tape stays where it was.
    return () => playback.stop();
  }, [translation, size.item, gap, speed, reverse, reduceMotion, paused, onScreen]);

  const Icon = stopped ? PlayIcon : PauseIcon;

  return (
    <div className={cn("flex items-center", className)}>
      <div
        ref={viewportRef}
        className={cn("min-w-0 flex-1 overflow-hidden motion-reduce:overflow-visible", viewportClassName)}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setHovering(true);
        }}
        onPointerLeave={() => setHovering(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        <motion.div className="flex w-max motion-reduce:w-auto" style={{ x: translation, gap }}>
          <ul
            ref={firstRef}
            role="list"
            aria-labelledby={labelledBy}
            // With reduced motion the list wraps, so the rows sit closer together than the items do.
            className="flex shrink-0 items-center motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:gap-y-1.5!"
            style={{ gap }}
          >
            {children}
          </ul>
          {Array.from({ length: copies }, (_, index) => (
            <ul
              key={index}
              role="presentation"
              aria-hidden="true"
              inert
              className="flex shrink-0 items-center motion-reduce:hidden"
              style={{ gap }}
            >
              {children}
            </ul>
          ))}
        </motion.div>
      </div>

      <button
        type="button"
        onClick={() => setStopped((value) => !value)}
        aria-label={`${stopped ? "Play" : "Pause"} ${controlsLabel}`}
        className={cn(
          "ml-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-[length:var(--outline-width)] border-pine bg-paper text-ink transition-transform hover:-translate-y-px active:translate-y-px motion-reduce:hidden",
          buttonClassName,
        )}
      >
        <Icon aria-hidden="true" weight="fill" className="size-4" />
      </button>
    </div>
  );
}
