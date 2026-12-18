"use client";

/*
 * CardFlip: a thick card you can turn over by dragging it, clicking it, or
 * pressing the button underneath.
 *
 * Adapted from Kokonut UI "Flick Card" (https://kokonutui.com),
 * components/kokonutui/card-flip.tsx, version 2.0.0, by @dorianbaffier.
 * MIT License, Copyright (c) 2025 kokonutUI.
 *
 * Adapted for PokeCap:
 * - A real <button> under the card turns it. The original is a focusable
 *   <div> that only answers pointer and key events, so a screen reader's
 *   double-tap, voice control or switch access could not flip it. The card
 *   itself is no longer a tab stop; the button is the keyboard way in, and a
 *   polite live region says which side is showing.
 * - `front` and `back` are required (the demo event ticket was removed), and
 *   the card has trading-card proportions (63 by 88).
 * - Always spins left and right; the top-over-bottom axis and the controlled
 *   `flipped` prop were removed.
 * - Colours use PokeCap tokens and the dark-mode classes are gone.
 * - Nothing is written to a ref while rendering (the site runs the React Compiler).
 * - The speed of a flick is capped, so a very fast swipe (or a jumpy
 *   trackpad) cannot send the card spinning past the face it is aimed at.
 * - `buttonClassName` lets the page give the button a scroll margin, so the
 *   card stays in view when the button is reached with the keyboard.
 * - As in the original: the hidden face is `inert` and `aria-hidden`, and
 *   under reduced motion the card changes sides at once with no spin and no
 *   hover tilt.
 */
import { ArrowsClockwiseIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode, type Ref } from "react";
import { capClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Degrees of turn per px of drag.
const DEG_PER_PX = 0.6;
// Spring that lands the card on a face, in degrees and seconds.
const STIFFNESS = 170;
const DAMPING = 20;
// How far ahead (in seconds of release velocity) the landing face is picked.
const PROJECTION = 0.22;
// A release faster than this (deg/s) always turns at least one face.
const FLICK_SPEED = 450;
// Never spin more than this many half turns from one flick.
const MAX_HALF_TURNS = 3;
// A release is never treated as faster than this (deg/s), so the spring cannot overshoot wildly.
const MAX_RELEASE_SPEED = 2400;
// Movement below this (px) is a click, not a drag.
const DRAG_SLOP = 4;
// How far the card lifts toward the viewer at 90 degrees, in px.
const LIFT = 30;
// Hover pre-tilt toward the pointer, in degrees.
const TILT = 6;
// Card thickness: stacked slices between the two faces.
const THICKNESS = 6;
const SLICES = 7;
const SLICE_DEPTHS = Array.from({ length: SLICES }, (_, i) => -THICKNESS / 2 + (THICKNESS * (i + 0.5)) / SLICES);
const SUBSTEP = 1 / 240;
// Release velocity is read from the last this-many ms of the drag.
const VELOCITY_WINDOW = 80;

export interface CardFlipProps {
  front: ReactNode;
  back: ReactNode;
  /** Accessible name of the card, for example "A card you can turn over". */
  label: string;
  /** Said by screen readers when each side comes up. */
  frontDescription: string;
  backDescription: string;
  /** Words on the button while the front, then the back, is showing. */
  turnLabel?: string;
  turnBackLabel?: string;
  /** Classes for the card itself: set its width here. */
  className?: string;
  /** Classes for both faces, such as background and border. */
  faceClassName?: string;
  /** Classes for the button under the card, such as a scroll margin as tall as the card. */
  buttonClassName?: string;
}

const mod2 = (n: number) => ((n % 2) + 2) % 2;
const sideOf = (angle: number) => mod2(Math.round(angle / 180)) === 1;
const nearestFace = (angle: number) => Math.round(angle / 180) * 180;

interface Sim {
  angle: number;
  velocity: number;
  target: number;
  raf: number;
  last: number;
  reduceMotion: boolean;
  pointerId: number | null;
  startX: number;
  startAngle: number;
  dragging: boolean;
  samples: { t: number; a: number }[];
}

const cardTransform = (angle: number, lift: number) =>
  `translateZ(${lift.toFixed(2)}px) rotateY(${angle.toFixed(2)}deg)`;

function releaseVelocity(samples: Sim["samples"], now: number) {
  const last = samples.at(-1);
  if (!last || now - last.t > VELOCITY_WINDOW) return 0;
  const first = samples.find((p) => last.t - p.t <= VELOCITY_WINDOW);
  if (!first || last.t <= first.t) return 0;
  return ((last.a - first.a) / (last.t - first.t)) * 1000;
}

export function CardFlip({
  front,
  back,
  label,
  frontDescription,
  backDescription,
  turnLabel = "Turn the card over",
  turnBackLabel = "Turn it back",
  className,
  faceClassName,
  buttonClassName,
}: CardFlipProps) {
  // Which face is turned toward the viewer right now (changes at 90 degrees).
  const [backVisible, setBackVisible] = useState(false);
  // Only true once the visitor has turned the card, so nothing is announced on load.
  const [touched, setTouched] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const frontBandRef = useRef<HTMLDivElement>(null);
  const backBandRef = useRef<HTMLDivElement>(null);
  const frontShadeRef = useRef<HTMLDivElement>(null);
  const backShadeRef = useRef<HTMLDivElement>(null);
  const backVisibleRef = useRef(false);

  const sim = useRef<Sim>({
    angle: 0,
    velocity: 0,
    target: 0,
    raf: 0,
    last: 0,
    reduceMotion: false,
    pointerId: null,
    startX: 0,
    startAngle: 0,
    dragging: false,
    samples: [],
  });

  /** Writes the current angle to the page. Called from handlers and animation frames only. */
  function draw() {
    const s = sim.current;
    const rad = (s.angle * Math.PI) / 180;
    const sin = Math.sin(rad);
    const turn = Math.abs(sin);
    const facing = Math.abs(Math.cos(rad));

    if (cardRef.current) cardRef.current.style.transform = cardTransform(s.angle, turn * LIFT);
    if (shadowRef.current) {
      // Floor shadow: narrows and fades as the card turns edge-on.
      shadowRef.current.style.transform = `scale(${(0.16 + 0.84 * facing).toFixed(3)}, ${(1 - turn * 0.12).toFixed(3)})`;
      shadowRef.current.style.opacity = (1 - turn * 0.45).toFixed(3);
    }
    // A flat band of light sweeps across whichever face is showing, and the face dims as it turns away.
    for (const band of [frontBandRef.current, backBandRef.current]) {
      if (!band) continue;
      band.style.opacity = (turn * 0.32).toFixed(3);
      band.style.transform = `translateX(${(sin * 140).toFixed(1)}%) rotate(18deg)`;
    }
    for (const shade of [frontShadeRef.current, backShadeRef.current]) {
      if (shade) shade.style.opacity = (turn * 0.14).toFixed(3);
    }

    const showsBack = sideOf(s.angle);
    if (showsBack !== backVisibleRef.current) {
      backVisibleRef.current = showsBack;
      setBackVisible(showsBack);
    }
  }

  function step(now: number) {
    const s = sim.current;
    const dt = Math.min(0.05, (now - s.last) / 1000);
    s.last = now;
    const n = Math.max(1, Math.ceil(dt / SUBSTEP));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      const force = -STIFFNESS * (s.angle - s.target) - DAMPING * s.velocity;
      s.velocity += force * h;
      s.angle += s.velocity * h;
    }
    if (Math.abs(s.angle - s.target) < 0.05 && Math.abs(s.velocity) < 0.5) {
      // Settled: park on 0 or 180 so the numbers never grow, then sleep.
      s.target = sideOf(s.target) ? 180 : 0;
      s.angle = s.target;
      s.velocity = 0;
      s.raf = 0;
      draw();
      return;
    }
    draw();
    s.raf = requestAnimationFrame(step);
  }

  /** Point the spring at a face and let it run. */
  function aim(target: number) {
    const s = sim.current;
    s.target = target;
    setTouched(true);
    if (s.reduceMotion) {
      // Reduced motion: no spin, land on the face at once.
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.target = sideOf(s.target) ? 180 : 0;
      s.angle = s.target;
      s.velocity = 0;
      draw();
      return;
    }
    if (!s.raf) {
      s.last = performance.now();
      s.raf = requestAnimationFrame(step);
    }
  }

  function flipBy(direction: number) {
    aim(nearestFace(sim.current.target) + 180 * direction);
  }

  useEffect(() => {
    const s = sim.current;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    s.reduceMotion = query.matches;
    const onChange = () => {
      s.reduceMotion = query.matches;
    };
    query.addEventListener("change", onChange);
    return () => {
      query.removeEventListener("change", onChange);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  function setTilt(x: number, y: number) {
    if (tiltRef.current) {
      tiltRef.current.style.transform = `rotateX(${(-y * TILT).toFixed(2)}deg) rotateY(${(x * TILT).toFixed(2)}deg)`;
    }
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    const s = sim.current;
    // One pointer at a time: a second finger does not steal the drag.
    if (s.pointerId !== null || e.button !== 0) return;
    s.pointerId = e.pointerId;
    s.startX = e.clientX;
    s.startAngle = s.angle;
    s.dragging = false;
    s.samples = [{ t: e.timeStamp, a: s.angle }];
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const s = sim.current;
    if (s.pointerId !== e.pointerId) {
      // The tilt follows the cursor: it is movement, so reduced motion skips it.
      if (e.pointerType !== "mouse" || s.reduceMotion || !rootRef.current) return;
      const r = rootRef.current.getBoundingClientRect();
      setTilt(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
      return;
    }
    const dx = e.clientX - s.startX;
    if (!s.dragging) {
      if (Math.abs(dx) < DRAG_SLOP) return;
      s.dragging = true;
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.velocity = 0;
      setTilt(0, 0);
    }
    // Under reduced motion a drag does not spin the card; letting go still turns it once.
    if (s.reduceMotion) return;
    // One to one: the card stays under the finger.
    s.angle = s.startAngle + dx * DEG_PER_PX;
    s.samples.push({ t: e.timeStamp, a: s.angle });
    if (s.samples.length > 8) s.samples.shift();
    draw();
  }

  function release(e: PointerEvent<HTMLDivElement>, cancelled: boolean) {
    const s = sim.current;
    if (s.pointerId !== e.pointerId) return;
    s.pointerId = null;
    if (!s.dragging) {
      if (!cancelled) {
        // A click pushes the half you pressed away from you.
        const r = e.currentTarget.getBoundingClientRect();
        flipBy(e.clientX > r.left + r.width / 2 ? 1 : -1);
      }
      return;
    }
    s.dragging = false;
    if (s.reduceMotion) {
      if (!cancelled) flipBy(e.clientX >= s.startX ? 1 : -1);
      return;
    }

    const measured = cancelled ? 0 : releaseVelocity(s.samples, e.timeStamp);
    const velocity = Math.max(-MAX_RELEASE_SPEED, Math.min(MAX_RELEASE_SPEED, measured));
    const from = nearestFace(s.startAngle);
    let target = nearestFace(s.angle + velocity * PROJECTION);
    if (Math.abs(velocity) > FLICK_SPEED && target === from) target = from + 180 * Math.sign(velocity);
    const limit = MAX_HALF_TURNS * 180;
    target = Math.max(from - limit, Math.min(from + limit, target));
    s.velocity = velocity;
    aim(target);
  }

  const face = cn(
    "absolute inset-0 overflow-hidden rounded-[inherit] bg-paper text-ink [backface-visibility:hidden]",
    faceClassName,
  );

  return (
    <div className="flex flex-col items-center gap-9">
      <div
        ref={rootRef}
        role="group"
        aria-label={label}
        className={cn(
          "relative aspect-[63/88] w-64 touch-pan-y rounded-[var(--radius-card)] select-none [perspective:1100px]",
          className,
        )}
        onLostPointerCapture={(e) => release(e, true)}
        onPointerCancel={(e) => release(e, true)}
        onPointerDown={onPointerDown}
        onPointerLeave={() => {
          if (sim.current.pointerId === null) setTilt(0, 0);
        }}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => release(e, false)}
      >
        <div
          ref={shadowRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[8%] -bottom-6 h-5 rounded-[50%] bg-ink/25 blur-md"
        />

        <div
          ref={tiltRef}
          className="relative h-full w-full rounded-[inherit] transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] [transform-style:preserve-3d] motion-reduce:transition-none"
        >
          <div
            ref={cardRef}
            className="relative h-full w-full cursor-grab rounded-[inherit] [transform-style:preserve-3d] active:cursor-grabbing"
            style={{ transform: cardTransform(0, 0) }}
          >
            {/* The edge: thin slices stacked between the two faces. */}
            {SLICE_DEPTHS.map((z) => (
              <div
                key={z}
                aria-hidden="true"
                className="absolute inset-0 rounded-[inherit] bg-pine"
                style={{ transform: `translateZ(${z.toFixed(3)}px)` }}
              />
            ))}

            <div
              aria-hidden={backVisible || undefined}
              inert={backVisible}
              className={face}
              style={{ transform: `translateZ(${THICKNESS / 2}px)` }}
            >
              {front}
              <LightBand bandRef={frontBandRef} shadeRef={frontShadeRef} />
            </div>

            <div
              aria-hidden={!backVisible || undefined}
              inert={!backVisible}
              className={face}
              style={{ transform: `rotateY(180deg) translateZ(${THICKNESS / 2}px)` }}
            >
              {back}
              <LightBand bandRef={backBandRef} shadeRef={backShadeRef} />
            </div>
          </div>
        </div>
      </div>

      <button type="button" className={cn(capClass({ tone: "paper" }), buttonClassName)} onClick={() => flipBy(1)}>
        <ArrowsClockwiseIcon aria-hidden="true" weight="bold" className="size-5" />
        {backVisible ? turnBackLabel : turnLabel}
      </button>

      {/* Tells screen reader users which side came up after they turned the card. */}
      <p role="status" className="visually-hidden">
        {touched ? (backVisible ? backDescription : frontDescription) : ""}
      </p>
    </div>
  );
}

function LightBand({ bandRef, shadeRef }: { bandRef: Ref<HTMLDivElement>; shadeRef: Ref<HTMLDivElement> }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div ref={shadeRef} className="absolute inset-0 bg-ink opacity-0" />
      <div ref={bandRef} className="h-[220%] w-1/3 shrink-0 bg-white opacity-0" />
    </div>
  );
}
