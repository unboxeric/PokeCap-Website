/*
 * The maths behind InteractiveBackground, kept apart from the canvas so it can
 * be tested without a browser. Nothing in this file touches the DOM.
 *
 * `causticTile` is adapted from Kokonut UI (https://kokonutui.com),
 * components/kokonutui/caustics-background.tsx, by @dorianbaffier. MIT License,
 * Copyright (c) 2025 kokonutUI.
 *
 * Adapted for PokeCap:
 * - The original draws its light web in a WebGL2 fragment shader on every
 *   frame. Here the same idea (the bright edges between drifting cells, a sharp
 *   core plus a soft halo) is worked out once in plain JavaScript and baked
 *   into a small tile that repeats seamlessly. The canvas then slides two
 *   copies of the tile across each other, which costs almost nothing.
 * - No ripples-in-the-shader, floating headline or floor shadows.
 */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

const TAU = Math.PI * 2;

/** Reads "#rgb", "#rrggbb" or "rgb(r g b)" / "rgb(r, g, b)". Anything else gives the fallback. */
export function parseColour(value: string, fallback: Rgb): Rgb {
  const text = value.trim().toLowerCase();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(text);
  if (hex?.[1]) {
    const digits = hex[1].length === 3 ? hex[1].replace(/./g, "$&$&") : hex[1];
    const number = Number.parseInt(digits, 16);
    return { r: (number >> 16) & 255, g: (number >> 8) & 255, b: number & 255 };
  }
  const rgb = /^rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)/.exec(text);
  if (rgb) {
    return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]) };
  }
  return fallback;
}

export function rgba(colour: Rgb, alpha: number): string {
  return `rgb(${Math.round(colour.r)} ${Math.round(colour.g)} ${Math.round(colour.b)} / ${alpha})`;
}

/** A small seeded random number generator, so the scene is the same on every visit. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * The web of light on a pool floor, as a square tile of brightness values
 * (0 to 255, row by row). The left edge matches the right and the top matches
 * the bottom, so the tile can repeat forever without a seam.
 *
 * @param size  width and height in pixels
 * @param cells how many light cells fit across the tile
 */
export function causticTile(size: number, cells: number, seed = 7): Uint8ClampedArray {
  const random = mulberry32(seed);
  const pointX = new Float32Array(cells * cells);
  const pointY = new Float32Array(cells * cells);
  for (let index = 0; index < cells * cells; index += 1) {
    pointX[index] = 0.5 + 0.42 * Math.sin(TAU * random());
    pointY[index] = 0.5 + 0.42 * Math.sin(TAU * random());
  }

  const tile = new Uint8ClampedArray(size * size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u0 = ((x + 0.5) / size) * cells;
      const v0 = ((y + 0.5) / size) * cells;
      // Bend the grid so the cells do not look like a honeycomb. Whole numbers
      // of waves across the tile keep the bend seamless too.
      const u = u0 + 0.3 * Math.sin((TAU * v0) / cells + 1.3) + 0.1 * Math.sin((TAU * 2 * v0) / cells);
      const v = v0 + 0.3 * Math.cos((TAU * u0) / cells + 0.4) + 0.1 * Math.cos((TAU * 3 * u0) / cells);
      const cellX = Math.floor(u);
      const cellY = Math.floor(v);
      const fx = u - cellX;
      const fy = v - cellY;

      // Distance to the nearest and second-nearest cell centre. Where the two
      // are almost equal we are on an edge between cells: that is the light.
      let nearest = 8;
      let second = 8;
      for (let j = -1; j <= 1; j += 1) {
        for (let i = -1; i <= 1; i += 1) {
          const wrappedX = (((cellX + i) % cells) + cells) % cells;
          const wrappedY = (((cellY + j) % cells) + cells) % cells;
          const index = wrappedY * cells + wrappedX;
          const dx = i + (pointX[index] ?? 0.5) - fx;
          const dy = j + (pointY[index] ?? 0.5) - fy;
          const distance = dx * dx + dy * dy;
          if (distance < nearest) {
            second = nearest;
            nearest = distance;
          } else if (distance < second) {
            second = distance;
          }
        }
      }
      const edge = Math.sqrt(second) - Math.sqrt(nearest);
      const line = (1 - smoothstep(0, 0.14, edge)) ** 2;
      const halo = 1 - smoothstep(0, 0.32, edge);
      tile[y * size + x] = Math.round(Math.min(1, line * 0.85 + halo * 0.18) * 255);
    }
  }
  return tile;
}

/** One drifting bubble. Positions and sizes are in CSS pixels. */
export interface Bubble {
  x: number;
  y: number;
  radius: number;
  /** How fast it rises, in pixels per second. */
  rise: number;
  /** Side-to-side sway: how wide, how fast, and where in the swing it starts. */
  swayWidth: number;
  swaySpeed: number;
  swayPhase: number;
  /** 0 is far away (small, slow, faint), 1 is close. */
  depth: number;
  /** Which of the brand colours it uses (an index the canvas looks up). */
  tint: number;
  /** A push from the pointer that fades out again. */
  pushX: number;
  pushY: number;
}

/** A few bubbles on a phone, a couple of dozen on a big screen. */
export function bubbleCount(width: number, height: number): number {
  return Math.min(24, Math.max(8, Math.round((width * height) / 85000)));
}

function newBubble(width: number, height: number, tints: number, random: () => number): Bubble {
  const depth = random();
  // Mostly small bubbles, with the odd big one up close.
  const radius = 7 + depth * depth * 44 + random() * 6;
  return {
    x: random() * width,
    y: random() * height,
    radius,
    rise: 5 + depth * 14 + random() * 4,
    swayWidth: 6 + random() * 16,
    swaySpeed: 0.25 + random() * 0.45,
    swayPhase: random() * TAU,
    depth,
    tint: Math.floor(random() * tints) % tints,
    pushX: 0,
    pushY: 0,
  };
}

export function createBubbles(width: number, height: number, tints: number, random: () => number): Bubble[] {
  return Array.from({ length: bubbleCount(width, height) }, () => newBubble(width, height, tints, random));
}

export interface BubbleForces {
  width: number;
  height: number;
  /** How far the page scrolled since the last step, in pixels (down is positive). */
  scrollDelta: number;
  /** Where the mouse is, if it is over the page. */
  pointer: { x: number; y: number } | null;
}

/** Moves every bubble on by `seconds`. Changes the bubbles in place. */
export function stepBubbles(bubbles: Bubble[], seconds: number, forces: BubbleForces, random: () => number): void {
  const { width, height, pointer } = forces;
  // A flick of the wheel should stir the bubbles, not throw them across the screen.
  const scroll = Math.max(-90, Math.min(90, forces.scrollDelta));
  const fade = Math.exp(-seconds * 2.2);

  for (const bubble of bubbles) {
    if (pointer) {
      const dx = bubble.x - pointer.x;
      const dy = bubble.y - pointer.y;
      const reach = 130 + bubble.radius;
      const distanceSquared = dx * dx + dy * dy;
      if (distanceSquared < reach * reach && distanceSquared > 0.01) {
        const distance = Math.sqrt(distanceSquared);
        const strength = (1 - distance / reach) * 260 * seconds;
        bubble.pushX += (dx / distance) * strength;
        bubble.pushY += (dy / distance) * strength;
      }
    }

    bubble.x += bubble.pushX * seconds * 4;
    // Near bubbles slide past faster than far ones when the page scrolls.
    bubble.y += bubble.pushY * seconds * 4 - bubble.rise * seconds - scroll * (0.12 + bubble.depth * 0.38);
    bubble.pushX *= fade;
    bubble.pushY *= fade;
    bubble.swayPhase += bubble.swaySpeed * seconds;

    const margin = bubble.radius + 24;
    if (bubble.y < -margin) {
      bubble.y = height + margin;
      bubble.x = random() * width;
    } else if (bubble.y > height + margin) {
      bubble.y = -margin;
      bubble.x = random() * width;
    }
    if (bubble.x < -margin) bubble.x = width + margin;
    else if (bubble.x > width + margin) bubble.x = -margin;
  }
}

/** Where a bubble is drawn: its position plus the sway. */
export function bubbleDrawX(bubble: Bubble): number {
  return bubble.x + Math.sin(bubble.swayPhase) * bubble.swayWidth;
}

/**
 * How many canvas pixels to use for each CSS pixel. Sharp enough to look good,
 * capped so a 4K or high-density screen does not cost four times as much: the
 * scene is soft, so nobody can see the difference.
 */
export function backingScale(
  cssWidth: number,
  cssHeight: number,
  devicePixelRatio: number,
  isPhone: boolean,
  pixelBudget = 1_000_000,
): number {
  // The scene is all soft shapes, so it is drawn small and stretched: a
  // quarter of the pixels costs a quarter of the time and looks the same.
  let scale = Math.min(Math.max(devicePixelRatio, 1), isPhone ? 1 : 1.25);
  const pixels = cssWidth * cssHeight * scale * scale;
  if (pixels > pixelBudget) scale *= Math.sqrt(pixelBudget / pixels);
  return scale;
}
