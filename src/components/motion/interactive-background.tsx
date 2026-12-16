"use client";

/*
 * InteractiveBackground: the living backdrop behind every page. Soft pools of
 * colour, a web of light like the floor of a shallow lagoon, and a few bubbles
 * drifting up. Bubbles drift away from the mouse, a soft light follows it, a
 * tap leaves a ripple, and scrolling stirs everything a little.
 *
 * Props:
 *   className?  extra classes for the <canvas> (it is already fixed, full
 *               screen, behind the page and ignores the pointer).
 *
 * Mount it ONCE, in src/app/layout.tsx. <body> must have the `isolate` class:
 * the canvas has a negative z-index, and without `isolate` it would be drawn
 * underneath the body's own gradient.
 *
 * The light web is adapted from Kokonut UI (https://kokonutui.com),
 * components/kokonutui/caustics-background.tsx, by @dorianbaffier. MIT License,
 * Copyright (c) 2025 kokonutUI. See background-scene.ts for what was changed:
 * in short, the WebGL shader became a small pre-drawn tile on a 2D canvas.
 *
 * Adapted for PokeCap:
 * - Canvas 2D only, no WebGL and no packages. Everything is drawn from a few
 *   small sprites made once, so a frame is a handful of image copies.
 * - Colours are read from the design tokens in globals.css, never typed here.
 * - Starts when the browser is idle after the first paint, runs at about 24
 *   frames a second at most, and stops while the tab is hidden.
 * - Holds still while the page is scrolling, so every bit of the frame budget
 *   goes to the scroll itself, then drifts gently back into step once the
 *   page stops. The canvas is fixed and on its own compositor layer, so a
 *   paused canvas costs the scroll nothing.
 * - Reduced motion, data saver, a 2G connection, a touch screen or a
 *   processor with four cores or fewer: one still frame, no loop and no
 *   pointer or scroll listeners.
 * - Nothing in the frame loop reads layout. The size is measured on load and
 *   on resize; the scroll position is noted by the scroll listener.
 * - The drawing is deliberately faint. Body text sits straight on top of it,
 *   so nothing here may darken the page enough to hurt contrast.
 * - It is decoration: aria-hidden, and it never takes pointer events.
 */
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import {
  backingScale,
  bubbleDrawX,
  causticTile,
  createBubbles,
  mulberry32,
  parseColour,
  rgba,
  stepBubbles,
  type Bubble,
  type Rgb,
} from "./background-scene";
import {
  COARSE_POINTER_QUERY,
  isConstrainedConnection,
  isLowPowerDevice,
  readConnection,
  REDUCED_MOTION_QUERY,
} from "./environment";

const TAU = Math.PI * 2;
/**
 * Draw at most this often: about 24 frames a second. With the slack in
 * `frame` that is every third refresh (20 fps) on a 60 Hz screen and 24 fps on
 * a 120 Hz one. The scene drifts slowly, so more would only cost battery.
 */
const FRAME_MS = 1000 / 24;
/** How long the page must have stopped scrolling before the scene moves again. */
const SCROLL_REST_MS = 200;
/** How quickly the scene catches up with the scroll position after a pause (a share per frame). */
const SCROLL_FOLLOW = 0.12;
/** The most the scene slides in one frame while catching up, in CSS pixels. */
const SCROLL_STEP_MAX = 60;
/** The most scrolling the scene will catch up on; anything beyond it is let go. */
const SCROLL_OWED_MAX = 720;
const TILE_SIZE = 192;
const SPRITE_SIZE = 128;
/** The moment in the animation that the still frame shows. */
const STILL_TIME = 14;
const MAX_RIPPLES = 5;

/** Used only if a design token cannot be read (it always can in a real browser). */
const WHITE: Rgb = { r: 255, g: 255, b: 255 };

interface Palette {
  light: Rgb;
  aqua: Rgb;
  bluebell: Rgb;
  lagoon: Rgb;
  butter: Rgb;
}

interface Ripple {
  x: number;
  y: number;
  born: number;
}

/** Numbers for checking the cost of a frame while developing. Not created in production. */
interface DebugStats {
  mode: "animated" | "still";
  frames: number;
  /** How many times scrolling paused the loop. */
  pauses: number;
  totalMs: number;
  maxMs: number;
  scale: number;
  bubbles: number;
}

function readPalette(): Palette {
  const styles = getComputedStyle(document.documentElement);
  const token = (name: string) => parseColour(styles.getPropertyValue(name), WHITE);
  return {
    light: token("--color-paper"),
    aqua: token("--color-aqua"),
    bluebell: token("--color-bluebell"),
    lagoon: token("--color-lagoon"),
    butter: token("--color-butter"),
  };
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  return context ? [canvas, context] : null;
}

/** The light web, as a repeating tile in the given colour. */
function makeTile(colour: Rgb): HTMLCanvasElement | null {
  const made = makeCanvas(TILE_SIZE);
  if (!made) return null;
  const [canvas, context] = made;
  const brightness = causticTile(TILE_SIZE, 4);
  const image = context.createImageData(TILE_SIZE, TILE_SIZE);
  for (let index = 0; index < brightness.length; index += 1) {
    image.data[index * 4] = colour.r;
    image.data[index * 4 + 1] = colour.g;
    image.data[index * 4 + 2] = colour.b;
    image.data[index * 4 + 3] = brightness[index] ?? 0;
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

/** A soft round glow that fades to nothing at its edge. */
function makeGlow(colour: Rgb, strength: number): HTMLCanvasElement | null {
  const made = makeCanvas(SPRITE_SIZE);
  if (!made) return null;
  const [canvas, context] = made;
  const half = SPRITE_SIZE / 2;
  const gradient = context.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, rgba(colour, strength));
  gradient.addColorStop(0.5, rgba(colour, strength * 0.45));
  gradient.addColorStop(1, rgba(colour, 0));
  context.fillStyle = gradient;
  context.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  return canvas;
}

/**
 * A bubble: almost clear in the middle, a tinted rim, and a gloss streak like
 * the logo letters.
 *
 * The rim is the only thing in the whole scene that is darker than the page,
 * so its strength is a contrast decision, not a taste one. At 0.2 here and at
 * most 0.8 when drawn (see `draw`), two rims crossing over the deepest part of
 * the blue pool still leave text-ink-soft above 4.5:1. Do not raise either
 * number without measuring again.
 */
function makeBubble(rim: Rgb, fill: Rgb, light: Rgb): HTMLCanvasElement | null {
  const made = makeCanvas(SPRITE_SIZE);
  if (!made) return null;
  const [canvas, context] = made;
  const centre = SPRITE_SIZE / 2;
  const radius = centre - 4;

  const body = context.createRadialGradient(centre, centre, radius * 0.25, centre, centre, radius);
  body.addColorStop(0, rgba(fill, 0.05));
  body.addColorStop(0.7, rgba(fill, 0.2));
  body.addColorStop(0.93, rgba(rim, 0.2));
  body.addColorStop(1, rgba(rim, 0));
  context.fillStyle = body;
  context.beginPath();
  context.arc(centre, centre, radius, 0, TAU);
  context.fill();

  // Light caught on the lower right edge.
  context.strokeStyle = rgba(light, 0.7);
  context.lineWidth = 3;
  context.lineCap = "round";
  context.beginPath();
  context.arc(centre, centre, radius * 0.8, 0.2, 1.15);
  context.stroke();

  // The gloss streak, top left.
  context.save();
  context.translate(centre - radius * 0.4, centre - radius * 0.46);
  context.rotate(-0.62);
  context.fillStyle = rgba(light, 0.9);
  context.beginPath();
  context.ellipse(0, 0, radius * 0.25, radius * 0.1, 0, 0, TAU);
  context.fill();
  context.restore();
  return canvas;
}

/**
 * Sets the scene up on a canvas and returns a function that tears it down.
 * Everything below runs outside React: it writes to the canvas only.
 */
function startBackground(canvas: HTMLCanvasElement): () => void {
  const context = canvas.getContext("2d");
  if (!context) return () => {};

  const palette = readPalette();
  const tile = makeTile(palette.light);
  const pools = [makeGlow(palette.aqua, 0.5), makeGlow(palette.butter, 0.6), makeGlow(palette.bluebell, 0.18)];
  const pointerGlow = makeGlow(palette.light, 0.5);
  const bubbleSprites = [
    makeBubble(palette.lagoon, palette.aqua, palette.light),
    makeBubble(palette.lagoon, palette.bluebell, palette.light),
    makeBubble(palette.lagoon, palette.butter, palette.light),
    makeBubble(palette.lagoon, palette.light, palette.light),
  ];
  const patternA = tile ? context.createPattern(tile, "repeat") : null;
  const patternB = tile ? context.createPattern(tile, "repeat") : null;
  const matrix = new DOMMatrix();

  const motionQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  const coarseQuery = window.matchMedia(COARSE_POINTER_QUERY);
  const random = mulberry32(20240607);

  let width = 0;
  let height = 0;
  let scale = 1;
  let bubbles: Bubble[] = [];
  let time = STILL_TIME;
  let lastFrame = 0;
  let stir = 0;
  /** The id of the queued animation frame, or 0 when none is queued. */
  let frameRequest = 0;
  let resizeTimer = 0;
  /** The animated mode is on: listeners are attached and the loop may run. */
  let running = false;

  // Scrolling. The listener only notes where the page is (`scrollTarget`).
  // The frame loop slides the scene by what it still owes (`scrollOwed`) a
  // little at a time; `scrollDrift` is how far the scene has slid in all.
  // Nothing in the loop asks the browser where the page is.
  let scrollTarget = window.scrollY;
  let scrollSeen = scrollTarget;
  let scrollOwed = 0;
  let scrollDrift = scrollTarget;
  let scrolling = false;
  let lastScrollAt = 0;
  let resumeTimer = 0;

  let pointer: { x: number; y: number } | null = null;
  let glowX = 0;
  let glowY = 0;
  let glowStrength = 0;
  const ripples: Ripple[] = [];

  const stats: DebugStats | null =
    process.env.NODE_ENV === "production"
      ? null
      : { mode: "still", frames: 0, pauses: 0, totalMs: 0, maxMs: 0, scale: 1, bubbles: 0 };
  if (stats) (window as Window & { __pokecapBackground?: DebugStats }).__pokecapBackground = stats;

  function wantsStill(): boolean {
    return motionQuery.matches || isConstrainedConnection(readConnection()) || isLowPowerDevice();
  }

  function measure() {
    // The only layout read, and it happens on load and on resize, never per frame.
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const isPhone = width < 768 || coarseQuery.matches;
    scale = backingScale(width, height, window.devicePixelRatio || 1, isPhone);
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    bubbles = createBubbles(width, height, bubbleSprites.length, mulberry32(11));
    if (stats) {
      stats.scale = scale;
      stats.bubbles = bubbles.length;
    }
  }

  function draw(scroll: number) {
    if (!context) return;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, width, height);

    // 1. Wide pools of colour that wander slowly. They give the glass header
    //    something to bend, and keep the page from looking flat.
    const poolSize = Math.max(width, height) * 0.9;
    pools.forEach((sprite, index) => {
      if (!sprite) return;
      const x = width * (0.5 + 0.42 * Math.sin(time * (0.05 + index * 0.013) + index * 2.1));
      const y = height * (0.5 + 0.38 * Math.cos(time * (0.04 + index * 0.011) + index * 1.3));
      context.drawImage(sprite, x - poolSize / 2, y - poolSize / 2, poolSize, poolSize);
    });

    // 2. The light web: two copies of the tile sliding across each other, so
    //    the bright knots form and dissolve like sunlight through water.
    if (patternA && patternB) {
      const scaleA = 3.1;
      matrix.a = scaleA;
      matrix.d = scaleA;
      matrix.e = (time * 7) % (TILE_SIZE * scaleA);
      matrix.f = (time * 4 - scroll * 0.1) % (TILE_SIZE * scaleA);
      patternA.setTransform(matrix);
      context.globalAlpha = 0.42 + stir * 0.18;
      context.fillStyle = patternA;
      context.fillRect(0, 0, width, height);

      const scaleB = 2.05;
      matrix.a = scaleB;
      matrix.d = scaleB;
      matrix.e = (-time * 5 + 90) % (TILE_SIZE * scaleB);
      matrix.f = (time * 6 - scroll * 0.18 + 40) % (TILE_SIZE * scaleB);
      patternB.setTransform(matrix);
      context.globalAlpha = 0.26 + stir * 0.14;
      context.fillStyle = patternB;
      context.fillRect(0, 0, width, height);
    }

    // 3. Bubbles. Far ones are smaller and fainter.
    for (const bubble of bubbles) {
      const sprite = bubbleSprites[bubble.tint];
      if (!sprite) continue;
      const size = bubble.radius * 2;
      context.globalAlpha = 0.45 + bubble.depth * 0.35;
      context.drawImage(sprite, bubbleDrawX(bubble) - bubble.radius, bubble.y - bubble.radius, size, size);
    }

    // 4. A soft light under the mouse, and ripples where it was pressed.
    if (pointerGlow && glowStrength > 0.01) {
      const size = 420;
      context.globalAlpha = glowStrength * 0.55;
      context.drawImage(pointerGlow, glowX - size / 2, glowY - size / 2, size, size);
    }
    context.lineWidth = 3;
    for (const ripple of ripples) {
      const age = time - ripple.born;
      const life = age / 1.5;
      if (life >= 1) continue;
      context.globalAlpha = (1 - life) ** 2 * 0.7;
      context.strokeStyle = rgba(palette.light, 1);
      context.beginPath();
      context.arc(ripple.x, ripple.y, 14 + life * 120, 0, TAU);
      context.stroke();
    }
    context.globalAlpha = 1;
  }

  function frame(now: number) {
    frameRequest = requestAnimationFrame(frame);
    const elapsed = now - lastFrame;
    // A little slack, so a 60 Hz screen draws every second frame rather than every third.
    if (elapsed < FRAME_MS - 3) return;
    const started = stats ? performance.now() : 0;
    // After a pause (a hidden tab, a slow frame) carry on gently instead of leaping ahead.
    const seconds = Math.min(elapsed, 100) / 1000;
    lastFrame = now;
    time += seconds;

    // Catch up with the scroll gently. After a long jump (a link to the
    // bottom of the page) forgive most of the distance: the scene only has to
    // look stirred, not travel the whole way, and nothing ever jumps.
    scrollOwed += scrollTarget - scrollSeen;
    scrollSeen = scrollTarget;
    scrollOwed = Math.max(-SCROLL_OWED_MAX, Math.min(SCROLL_OWED_MAX, scrollOwed));
    const scrollDelta = Math.max(-SCROLL_STEP_MAX, Math.min(SCROLL_STEP_MAX, scrollOwed * SCROLL_FOLLOW));
    scrollOwed -= scrollDelta;
    scrollDrift += scrollDelta;
    stir += (Math.min(1, Math.abs(scrollDelta) / 45) - stir) * 0.14;

    stepBubbles(bubbles, seconds, { width, height, scrollDelta, pointer }, random);

    if (pointer) {
      glowX += (pointer.x - glowX) * 0.16;
      glowY += (pointer.y - glowY) * 0.16;
      glowStrength += (1 - glowStrength) * 0.08;
    } else {
      glowStrength *= 0.92;
    }
    while (ripples.length > 0 && time - (ripples[0]?.born ?? 0) > 1.5) ripples.shift();

    draw(scrollDrift);

    if (stats) {
      const cost = performance.now() - started;
      stats.frames += 1;
      stats.totalMs += cost;
      stats.maxMs = Math.max(stats.maxMs, cost);
    }
  }

  function onPointerMove(event: PointerEvent) {
    // Touch has no hover: a finger on the screen is scrolling, not pointing.
    if (event.pointerType === "touch") return;
    if (!pointer) {
      glowX = event.clientX;
      glowY = event.clientY;
    }
    pointer = { x: event.clientX, y: event.clientY };
  }
  function onPointerDown(event: PointerEvent) {
    if (ripples.length >= MAX_RIPPLES) ripples.shift();
    ripples.push({ x: event.clientX, y: event.clientY, born: time });
  }
  function onPointerGone() {
    pointer = null;
  }

  /** Queues the next frame, unless the loop is off or the page is scrolling. */
  function startLoop() {
    if (frameRequest !== 0 || !running || scrolling) return;
    lastFrame = performance.now();
    frameRequest = requestAnimationFrame(frame);
  }

  function stopLoop() {
    cancelAnimationFrame(frameRequest);
    frameRequest = 0;
  }

  /** Waits until the page has been still for SCROLL_REST_MS, then lets the scene move again. */
  function scheduleResume(delay: number) {
    resumeTimer = window.setTimeout(() => {
      resumeTimer = 0;
      const quiet = performance.now() - lastScrollAt;
      if (quiet < SCROLL_REST_MS) {
        scheduleResume(SCROLL_REST_MS - quiet);
        return;
      }
      scrolling = false;
      startLoop();
    }, delay);
  }

  // Runs for every scroll event, so it only takes notes: one number read, no
  // drawing, and at most one timer for the whole scroll.
  function onScroll() {
    scrollTarget = window.scrollY;
    lastScrollAt = performance.now();
    if (scrolling) return;
    scrolling = true;
    stopLoop();
    if (stats) stats.pauses += 1;
    scheduleResume(SCROLL_REST_MS);
  }

  function play() {
    if (running || document.hidden) return;
    running = true;
    scrollTarget = window.scrollY;
    scrollSeen = scrollTarget;
    scrollOwed = 0;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerGone);
    window.addEventListener("blur", onPointerGone);
    startLoop();
  }

  function stop() {
    if (!running) return;
    running = false;
    stopLoop();
    window.clearTimeout(resumeTimer);
    resumeTimer = 0;
    scrolling = false;
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerdown", onPointerDown);
    document.documentElement.removeEventListener("pointerleave", onPointerGone);
    window.removeEventListener("blur", onPointerGone);
    pointer = null;
  }

  /** Chooses between the loop and the single still frame, and (re)draws. */
  function apply() {
    const still = wantsStill();
    if (stats) stats.mode = still ? "still" : "animated";
    if (still) {
      stop();
      time = STILL_TIME;
      glowStrength = 0;
      ripples.length = 0;
      draw(0);
    } else if (document.hidden) {
      stop();
    } else {
      play();
    }
  }

  function onResize() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      // A phone hiding its address bar changes the height by a little; the
      // canvas is already as tall as the tallest viewport, so ignore that.
      if (canvas.clientWidth === width && Math.abs(canvas.clientHeight - height) < 120) return;
      measure();
      if (running) return;
      apply();
    }, 180);
  }

  measure();
  apply();
  // Fade in rather than pop in. (The canvas is not glass and holds no glass, so opacity is safe here.)
  canvas.style.opacity = "1";

  const connection = readConnection();
  document.addEventListener("visibilitychange", apply);
  motionQuery.addEventListener("change", apply);
  coarseQuery.addEventListener("change", apply);
  connection?.addEventListener?.("change", apply);
  window.addEventListener("resize", onResize, { passive: true });

  return () => {
    stop();
    window.clearTimeout(resizeTimer);
    document.removeEventListener("visibilitychange", apply);
    motionQuery.removeEventListener("change", apply);
    coarseQuery.removeEventListener("change", apply);
    connection?.removeEventListener?.("change", apply);
    window.removeEventListener("resize", onResize);
  };
}

export interface InteractiveBackgroundProps {
  className?: string;
}

export function InteractiveBackground({ className }: InteractiveBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Wait until the browser has nothing better to do, so the page's own
    // content always paints first.
    let teardown: (() => void) | undefined;
    const begin = () => {
      teardown = startBackground(canvas);
    };
    if (typeof window.requestIdleCallback === "function") {
      const idle = window.requestIdleCallback(begin, { timeout: 1500 });
      return () => {
        window.cancelIdleCallback(idle);
        teardown?.();
      };
    }
    const timer = window.setTimeout(begin, 300);
    return () => {
      window.clearTimeout(timer);
      teardown?.();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      // h-lvh: as tall as the screen ever gets, so a phone showing or hiding
      // its address bar never leaves a gap or forces a redraw.
      // will-change-transform and contain strict: its own compositor layer, so
      // the page scrolls over it without ever repainting it, and drawing on
      // it never makes the browser look at the rest of the page.
      className={cn(
        "pointer-events-none fixed top-0 left-0 -z-10 h-lvh w-full opacity-0 transition-opacity duration-1000 ease-out will-change-transform [contain:strict]",
        className,
      )}
    />
  );
}
