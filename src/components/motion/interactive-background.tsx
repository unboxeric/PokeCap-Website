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
 * - Starts when the browser is idle after the first paint, runs at about 30
 *   frames a second, and stops while the tab is hidden.
 * - Reduced motion, data saver or a 2G connection: one still frame, no loop
 *   and no pointer or scroll listeners.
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
import { isConstrainedConnection, readConnection, REDUCED_MOTION_QUERY } from "./environment";

const TAU = Math.PI * 2;
/** Draw at most this often: about 30 frames a second. */
const FRAME_MS = 1000 / 30;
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
  const coarseQuery = window.matchMedia("(pointer: coarse)");
  const random = mulberry32(20240607);

  let width = 0;
  let height = 0;
  let scale = 1;
  let bubbles: Bubble[] = [];
  let time = STILL_TIME;
  let lastFrame = 0;
  let lastScroll = window.scrollY;
  let stir = 0;
  let frameRequest = 0;
  let resizeTimer = 0;
  let running = false;

  let pointer: { x: number; y: number } | null = null;
  let glowX = 0;
  let glowY = 0;
  let glowStrength = 0;
  const ripples: Ripple[] = [];

  const stats: DebugStats | null =
    process.env.NODE_ENV === "production"
      ? null
      : { mode: "still", frames: 0, totalMs: 0, maxMs: 0, scale: 1, bubbles: 0 };
  if (stats) (window as Window & { __pokecapBackground?: DebugStats }).__pokecapBackground = stats;

  function wantsStill(): boolean {
    return motionQuery.matches || isConstrainedConnection(readConnection());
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

    const scroll = window.scrollY;
    const scrollDelta = scroll - lastScroll;
    lastScroll = scroll;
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

    draw(scroll);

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

  function play() {
    if (running || document.hidden) return;
    running = true;
    lastFrame = performance.now();
    lastScroll = window.scrollY;
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerGone);
    window.addEventListener("blur", onPointerGone);
    frameRequest = requestAnimationFrame(frame);
  }

  function stop() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(frameRequest);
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
  connection?.addEventListener?.("change", apply);
  window.addEventListener("resize", onResize, { passive: true });

  return () => {
    stop();
    window.clearTimeout(resizeTimer);
    document.removeEventListener("visibilitychange", apply);
    motionQuery.removeEventListener("change", apply);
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
      className={cn(
        "pointer-events-none fixed top-0 left-0 -z-10 h-lvh w-full opacity-0 transition-opacity duration-1000 ease-out",
        className,
      )}
    />
  );
}
