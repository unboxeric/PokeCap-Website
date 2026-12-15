"use client";

/*
 * StickyScenes: "scrollytelling". On a roomy screen a picture stays pinned on
 * one side while short pieces of text scroll past on the other, and the
 * picture changes to match the piece you are reading.
 *
 * Props:
 *   scenes      the steps, in order. Each is
 *                 { id: string, media?: ReactNode, content: ReactNode }
 *               `media` is the picture for that step (a MediaImage, a card, a
 *               drawing) and `content` is its text (start it with a heading).
 *               Plain data, so a Server Component can pass it.
 *   stage?      one element that stays pinned for the whole section, instead
 *               of (or behind) the per-step pictures. If it is a Client
 *               Component it can call useScenes() to follow the scroll.
 *   mediaSide?  "left" (default) or "right": which side the pinned picture is on.
 *   className?        for the outer wrapper.
 *   stageClassName?   for the pinned frame (for example a `sticker` look).
 *   stepClassName?    for each text block.
 *
 * useScenes() (inside `stage`, `media` or `content`, Client Components only)
 * returns
 *   progress  a motion value from 0 (the section's top reaches the middle of
 *             the screen) to 1 (its bottom does). Feed it to useTransform.
 *   active    the index of the step being read (0-based).
 *   count     how many steps there are.
 *   pinned    true while the pinned layout is in use.
 *
 * Two layouts, one set of markup:
 *
 * - Stacked (how it arrives from the server): each step is its picture next to
 *   or above its text, one after another. This is what you get without
 *   JavaScript, with reduced motion, on screens narrower than 768px and on
 *   screens shorter than 520px. Nothing is hidden and nothing is pinned.
 * - Pinned (switched on in the browser when there is room and motion is
 *   welcome): pictures share one sticky frame, and the one for the active
 *   step is shown.
 *
 * It never takes over scrolling: the pin is plain `position: sticky`, there is
 * no scroll snapping, and the section is exactly as tall as its text. Because
 * the switch to the pinned layout happens after the page loads and changes the
 * section's height, do not put this at the very top of a page.
 *
 * Ancestors must not have `overflow: hidden` or `auto` (sticky stops working);
 * use `overflow-clip` if something needs clipping.
 */
import { useScroll, type MotionValue } from "motion/react";
import { createContext, use, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "./environment";

export interface Scene {
  /** A short, stable id, used as the React key. */
  id: string;
  media?: ReactNode;
  content: ReactNode;
}

export interface ScenesState {
  progress: MotionValue<number>;
  active: number;
  count: number;
  pinned: boolean;
}

/** Room for the pinned layout, and the visitor is happy with motion. */
const PINNED_QUERY = "(min-width: 768px) and (min-height: 520px) and (prefers-reduced-motion: no-preference)";

const ScenesContext = createContext<ScenesState | null>(null);

/** The scroll state of the StickyScenes this component is inside. */
export function useScenes(): ScenesState {
  const state = use(ScenesContext);
  if (!state) throw new Error("useScenes() must be used inside <StickyScenes>.");
  return state;
}

export interface StickyScenesProps {
  scenes: readonly Scene[];
  stage?: ReactNode;
  mediaSide?: "left" | "right";
  className?: string;
  stageClassName?: string;
  stepClassName?: string;
}

export function StickyScenes({
  scenes,
  stage,
  mediaSide = "left",
  className,
  stageClassName,
  stepClassName,
}: StickyScenesProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  // False on the server and during hydration, so the stacked layout is what arrives.
  const pinned = useMediaQuery(PINNED_QUERY, false);
  const { scrollYProgress } = useScroll({ target: rootRef, offset: ["start center", "end center"] });

  // The active step is the one crossing the middle of the screen. An
  // IntersectionObserver reports that only when it changes, so there is no
  // work per scroll frame and React re-renders once per step.
  useEffect(() => {
    const root = rootRef.current;
    if (!pinned || !root || typeof IntersectionObserver === "undefined") return;
    const steps = Array.from(root.querySelectorAll<HTMLElement>("[data-scene-step]"));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = steps.indexOf(entry.target as HTMLElement);
          if (index >= 0) setActive(index);
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    steps.forEach((step) => observer.observe(step));
    return () => observer.disconnect();
  }, [pinned, scenes.length]);

  const mediaColumn = mediaSide === "left" ? "md:col-start-1" : "md:col-start-2";
  const textColumn = mediaSide === "left" ? "md:col-start-2" : "md:col-start-1";
  const stickyFrame =
    // A column flex box: what is inside is centred top to bottom and keeps the full width.
    "sticky top-[calc(var(--header-height)+2rem)] flex h-[calc(100svh-var(--header-height)-4rem)] flex-col justify-center self-start";

  return (
    <ScenesContext value={{ progress: scrollYProgress, active, count: scenes.length, pinned }}>
      <div
        ref={rootRef}
        data-pinned={pinned ? "true" : "false"}
        className={cn(pinned ? "relative grid grid-cols-2 gap-x-12 lg:gap-x-20" : "relative flex flex-col gap-14", className)}
      >
        {stage ? (
          <div
            className={cn(pinned ? cn(stickyFrame, mediaColumn, "row-start-1") : "w-full", stageClassName)}
            style={pinned ? { gridRow: `1 / span ${scenes.length}` } : undefined}
          >
            {stage}
          </div>
        ) : null}

        {scenes.map((scene, index) => {
          const isActive = index === active;
          return (
            // `contents` removes this wrapper from the layout when pinned, so
            // the picture and the text can sit in different grid columns.
            <div
              key={scene.id}
              className={pinned ? "contents" : "grid items-center gap-6 md:grid-cols-2 md:gap-12"}
            >
              {scene.media ? (
                <div
                  className={cn(
                    pinned
                      ? cn(
                          stickyFrame,
                          mediaColumn,
                          // Only opacity and a small scale change between steps: cheap, and no layout moves.
                          "transition-[opacity,scale] duration-500 ease-out",
                          isActive ? "scale-100 opacity-100" : "pointer-events-none scale-[0.97] opacity-0",
                        )
                      : cn("w-full", mediaSide === "right" && "md:order-2"),
                    stageClassName,
                  )}
                  style={pinned ? { gridRow: `1 / span ${scenes.length}` } : undefined}
                  // If the keyboard lands on something inside a picture that is
                  // not showing, show it: focus must never sit on something invisible.
                  onFocusCapture={pinned ? () => setActive(index) : undefined}
                >
                  {scene.media}
                </div>
              ) : null}

              <div
                data-scene-step=""
                data-active={pinned && isActive ? "true" : undefined}
                className={cn(
                  pinned
                    ? cn(
                        textColumn,
                        "border-pine/20 data-[active=true]:border-teal flex min-h-[72svh] flex-col justify-center border-l-4 pl-6 transition-colors duration-300",
                      )
                    : "w-full",
                  stepClassName,
                )}
                style={pinned ? { gridRow: index + 1 } : undefined}
              >
                {scene.content}
              </div>
            </div>
          );
        })}
      </div>
    </ScenesContext>
  );
}
