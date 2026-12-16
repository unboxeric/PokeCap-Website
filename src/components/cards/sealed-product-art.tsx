import { useId, type CSSProperties, type ReactNode } from "react";
import type { ProductPalette, SealedKind } from "@/data/product-examples";
import { cn } from "@/lib/utils";
import styles from "./sealed-product-art.module.css";

/**
 * Drawn sealed product: booster boxes, packs, an elite trainer box, a tin and
 * a blister pack, each lit from the top left with shrink-wrap shine.
 *
 *   <SealedProductArt kind="booster-box" palette="teal" />
 *
 * These are our own drawings, made of plain shapes. They copy no real box
 * art, set logo or character, and carry no words (the caption next to them
 * says what they are). They are decoration, hidden from screen readers.
 *
 * Every drawing uses the same 120 by 120 frame and stands on the same ground
 * shadow, so a row of different items lines up.
 */

/** The four colours of a drawing, taken from the site's colour tokens. */
const palettes: Record<ProductPalette, { base: string; deep: string; light: string; accent: string }> = {
  teal: {
    base: "var(--color-teal)",
    deep: "var(--color-teal-deep)",
    light: "var(--color-aqua)",
    accent: "var(--color-butter)",
  },
  berry: {
    base: "var(--color-berry)",
    deep: "color-mix(in oklab, var(--color-berry) 62%, var(--color-ink))",
    light: "var(--color-berry-soft)",
    accent: "var(--color-butter)",
  },
  caramel: {
    base: "var(--color-caramel)",
    deep: "var(--color-caramel-deep)",
    light: "var(--color-butter)",
    accent: "var(--color-berry)",
  },
  lagoon: {
    base: "var(--color-lagoon)",
    deep: "var(--color-teal-deep)",
    light: "var(--color-aqua)",
    accent: "var(--color-butter)",
  },
  pine: {
    base: "var(--color-pine)",
    deep: "var(--color-ink)",
    light: "var(--color-mist)",
    accent: "var(--color-caramel)",
  },
  cocoa: {
    base: "var(--color-cocoa)",
    deep: "color-mix(in oklab, var(--color-cocoa) 58%, var(--color-ink))",
    light: "var(--color-caramel)",
    accent: "var(--color-butter)",
  },
  leaf: {
    base: "var(--color-leaf)",
    deep: "color-mix(in oklab, var(--color-leaf) 58%, var(--color-ink))",
    light: "var(--color-leaf-soft)",
    accent: "var(--color-butter)",
  },
  bluebell: {
    base: "var(--color-bluebell)",
    deep: "var(--color-lagoon)",
    light: "var(--color-foam)",
    accent: "var(--color-berry)",
  },
};

// Shorthands for the palette colours, so the shapes below stay readable.
const BASE = "var(--p-base)";
const DEEP = "var(--p-deep)";
const LIGHT = "var(--p-light)";
const ACCENT = "var(--p-accent)";
const PAPER = "var(--color-paper)";
const PINE = "var(--color-pine)";
const INK = "var(--color-ink)";
/** The lit top of a box: the main colour with some white in it. */
const TOP = "color-mix(in oklab, var(--p-base) 68%, var(--color-paper))";

/** A four-pointed sparkle with curved sides: our own emblem, not anyone's logo. */
function sparkle(cx: number, cy: number, r: number) {
  return `M${cx} ${cy - r}Q${cx} ${cy} ${cx + r} ${cy}Q${cx} ${cy} ${cx} ${cy + r}Q${cx} ${cy} ${cx - r} ${cy}Q${cx} ${cy} ${cx} ${cy - r}Z`;
}

/** A zig-zag edge from x1 to x2, used for the crimped ends of a pack. */
function zigzag(x1: number, x2: number, y: number, depth: number, teeth: number) {
  const step = (x2 - x1) / teeth;
  let d = "";
  for (let i = 0; i < teeth; i++) {
    d += ` L${(x1 + step * (i + 0.5)).toFixed(2)} ${y + depth} L${(x1 + step * (i + 1)).toFixed(2)} ${y}`;
  }
  return d;
}

/** A few rounded bars standing in for small print: realistic, but no words. */
function PrintBars({ x, y, widths, fill = INK, opacity = 0.35 }: { x: number; y: number; widths: number[]; fill?: string; opacity?: number }) {
  return (
    <g style={{ fill }} opacity={opacity}>
      {widths.map((width, index) => (
        <rect key={index} x={x} y={y + index * 2.6} width={width} height="1.3" rx="0.65" />
      ))}
    </g>
  );
}

/** The soft shadow every item stands on. */
function Ground({ id, rx = 42 }: { id: string; rx?: number }) {
  return (
    <>
      <defs>
        <radialGradient id={`${id}-ground`}>
          <stop offset="0" style={{ stopColor: INK }} stopOpacity="0.32" />
          <stop offset="1" style={{ stopColor: INK }} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="108" rx={rx} ry="6" fill={`url(#${id}-ground)`} />
    </>
  );
}

/** Light from the top left over a face: a touch of white, then a touch of shade. */
function FaceLight({ id }: { id: string }) {
  return (
    <linearGradient id={`${id}-light`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" style={{ stopColor: PAPER }} stopOpacity="0.32" />
      <stop offset="0.45" style={{ stopColor: PAPER }} stopOpacity="0" />
      <stop offset="1" style={{ stopColor: INK }} stopOpacity="0.22" />
    </linearGradient>
  );
}

/**
 * Shrink-wrap shine over a shape: two diagonal streaks of light, clipped to
 * the item. The streaks slide a little on hover (see the CSS module).
 */
function Wrap({ clip }: { clip: string }) {
  return (
    <g clipPath={`url(#${clip})`} pointerEvents="none">
      <g className={styles.sheen}>
        <polygon points="14,118 30,118 92,8 76,8" style={{ fill: PAPER }} opacity="0.3" />
        <polygon points="36,118 40,118 102,8 98,8" style={{ fill: PAPER }} opacity="0.45" />
      </g>
    </g>
  );
}

/**
 * A box seen from slightly above and to the left: front, top and right side.
 * `front` and `side` are drawn inside their faces.
 */
interface BoxGeometry {
  x: number;
  y: number;
  w: number;
  h: number;
  /** How far the back of the box sits to the right and up. */
  dx: number;
  dy: number;
}

function boxFaces({ x, y, w, h, dx, dy }: BoxGeometry) {
  const r = x + w;
  const b = y + h;
  return {
    front: `M${x} ${y}H${r}V${b}H${x}Z`,
    top: `M${x} ${y}L${x + dx} ${y - dy}H${r + dx}L${r} ${y}Z`,
    side: `M${r} ${y}L${r + dx} ${y - dy}V${b - dy}L${r} ${b}Z`,
    outline: `M${x} ${y}L${x + dx} ${y - dy}H${r + dx}V${b - dy}L${r} ${b}H${x}Z`,
  };
}

function Box({
  id,
  geometry,
  front,
  side,
  top,
  children,
}: {
  id: string;
  geometry: BoxGeometry;
  front: ReactNode;
  side?: ReactNode;
  top?: ReactNode;
  children?: ReactNode;
}) {
  const faces = boxFaces(geometry);
  const { x, y, w, h, dx, dy } = geometry;
  return (
    <>
      <defs>
        <clipPath id={`${id}-front`}>
          <path d={faces.front} />
        </clipPath>
        <clipPath id={`${id}-side`}>
          <path d={faces.side} />
        </clipPath>
        <clipPath id={`${id}-top`}>
          <path d={faces.top} />
        </clipPath>
        <clipPath id={`${id}-all`}>
          <path d={faces.outline} />
        </clipPath>
      </defs>

      {/* Faces: the top catches the light, the side is in shade. */}
      <path d={faces.top} style={{ fill: TOP }} />
      <path d={faces.side} style={{ fill: DEEP }} />
      <path d={faces.front} style={{ fill: BASE }} />

      <g clipPath={`url(#${id}-front)`}>
        {front}
        <path d={faces.front} fill={`url(#${id}-light)`} />
      </g>
      {side && <g clipPath={`url(#${id}-side)`}>{side}</g>}
      {top && <g clipPath={`url(#${id}-top)`}>{top}</g>}

      {children}

      {/* The wrap: shine, a bright line where it folds over the front edge, a seam on the side. */}
      <Wrap clip={`${id}-all`} />
      <path d={`M${x + 0.8} ${y + 0.6}H${x + w - 0.6}`} style={{ stroke: PAPER }} strokeWidth="0.9" opacity="0.75" />
      <path
        d={`M${x + w + dx * 0.55} ${y - dy * 0.55 + 2}V${y + h - dy * 0.55 - 2}`}
        style={{ stroke: PAPER }}
        strokeWidth="0.6"
        opacity="0.45"
      />
      <path
        d={`M${x + w + dx} ${y - dy}l-6 4.2 6 3.4z`}
        style={{ fill: PAPER }}
        opacity="0.4"
      />
      <path d={`M${x + 2} ${y + h - 1}q4-3 9-1`} fill="none" style={{ stroke: PAPER }} strokeWidth="0.6" opacity="0.5" />

      {/* Outlines: a thick one round the whole box, thin ones on the inner edges. */}
      <path d={`M${x + w} ${y}V${y + h}M${x + w} ${y}L${x} ${y}M${x + w} ${y}l${dx} ${-dy}`} fill="none" style={{ stroke: PINE }} strokeWidth="0.8" strokeLinejoin="round" />
      <path d={faces.outline} fill="none" style={{ stroke: PINE }} strokeWidth="1.6" strokeLinejoin="round" />
    </>
  );
}

function BoosterBox({ id }: { id: string }) {
  const g = { x: 12, y: 46, w: 72, h: 58, dx: 22, dy: 16 };
  return (
    <Box
      id={id}
      geometry={g}
      front={
        <>
          <polygon points="12,82 84,60 84,74 12,96" style={{ fill: ACCENT }} opacity="0.9" />
          <polygon points="12,96 84,74 84,77 12,99" style={{ fill: DEEP }} opacity="0.6" />
          <circle cx="34" cy="64" r="12.5" fill="none" style={{ stroke: LIGHT }} strokeWidth="1.4" opacity="0.8" />
          <path d={sparkle(34, 64, 10)} style={{ fill: PAPER, stroke: PINE }} strokeWidth="0.8" strokeLinejoin="round" />
          <rect x="52" y="86" width="27" height="12" rx="2" style={{ fill: PAPER, stroke: PINE }} strokeWidth="0.7" />
          <PrintBars x={55} y={89} widths={[18, 12, 15]} />
          <PrintBars x={58} y={52} widths={[20, 14]} fill={PAPER} opacity={0.6} />
        </>
      }
      side={
        <>
          <polygon points="84,62 106,46 106,58 84,74" style={{ fill: ACCENT }} opacity="0.7" />
          <PrintBars x={90} y={80} widths={[10, 8, 11]} fill={PAPER} opacity={0.35} />
        </>
      }
      top={<polygon points="20,46 84,46 92,40 28,40" style={{ fill: PAPER }} opacity="0.18" />}
    />
  );
}

function JapaneseBox({ id }: { id: string }) {
  const g = { x: 32, y: 52, w: 46, h: 52, dx: 16, dy: 12 };
  // Vertical bands of colour across the front: x position, width, colour.
  const stripes: [number, number, string][] = [
    [32, 7, LIGHT],
    [39, 9, BASE],
    [48, 3, ACCENT],
    [51, 13, DEEP],
    [64, 4, LIGHT],
    [68, 10, ACCENT],
  ];
  return (
    <Box
      id={id}
      geometry={g}
      front={
        <>
          {stripes.map(([x, width, fill]) => (
            <rect key={x} x={x} y="52" width={width} height="52" style={{ fill }} />
          ))}
          <circle cx="57.5" cy="70" r="7.5" style={{ fill: PAPER, stroke: PINE }} strokeWidth="0.7" />
          <path d={sparkle(57.5, 70, 5.5)} style={{ fill: ACCENT, stroke: PINE }} strokeWidth="0.5" />
          <rect x="36" y="94" width="38" height="6" rx="1.4" style={{ fill: PAPER }} opacity="0.92" />
          <PrintBars x={39} y={95.6} widths={[20]} opacity={0.4} />
        </>
      }
      side={
        <>
          <rect x="78" y="30" width="5" height="80" style={{ fill: ACCENT }} opacity="0.55" transform="skewY(-36.87)" />
          <PrintBars x={83} y={78} widths={[7, 5]} fill={PAPER} opacity={0.4} />
        </>
      }
    />
  );
}

function EliteTrainerBox({ id }: { id: string }) {
  const g = { x: 18, y: 40, w: 66, h: 64, dx: 18, dy: 13 };
  // The lid comes down to here on the front.
  const lid = 76;
  return (
    <Box
      id={id}
      geometry={g}
      front={
        <>
          {/* The lower box under the lid, a shade darker. */}
          <rect x="18" y={lid} width="66" height="28" style={{ fill: DEEP }} />
          <rect x="18" y={lid + 0.8} width="66" height="2.4" style={{ fill: INK }} opacity="0.3" />
          <rect x="22" y="92" width="24" height="8" rx="1.6" style={{ fill: PAPER }} opacity="0.9" />
          <PrintBars x={25} y={94} widths={[16, 10]} opacity={0.4} />
          {/* The lid. */}
          <polygon points="18,48 84,62 84,70 18,56" style={{ fill: ACCENT }} opacity="0.85" />
          <circle cx="51" cy="58" r="12.5" style={{ fill: LIGHT, stroke: PINE }} strokeWidth="0.8" />
          <path d={sparkle(51, 58, 9.5)} style={{ fill: PAPER, stroke: PINE }} strokeWidth="0.7" strokeLinejoin="round" />
          <path d={`M18 ${lid}H84`} style={{ stroke: PINE }} strokeWidth="0.9" />
        </>
      }
      side={
        <>
          <path d={`M84 ${lid}L102 ${lid - 13}V91L84 104Z`} style={{ fill: INK }} opacity="0.25" />
          <path d={`M84 ${lid}L102 ${lid - 13}`} style={{ stroke: PINE }} strokeWidth="0.9" />
          <rect x="88" y="38" width="10" height="2.6" rx="1.3" style={{ fill: PAPER }} opacity="0.35" transform="skewY(-35.8)" />
        </>
      }
    />
  );
}

function BoosterPack({ id }: { id: string }) {
  const left = 38;
  const right = 82;
  const top = 12;
  const bottom = 104;
  const outline = `M${left} ${top}${zigzag(left, right, top, 2.4, 16)} V${bottom}${zigzag(right, left, bottom, -2.4, 16)} Z`;
  return (
    <g transform="rotate(-4 60 60)">
      <defs>
        <linearGradient id={`${id}-foil`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: LIGHT }} />
          <stop offset="0.26" style={{ stopColor: BASE }} />
          <stop offset="0.44" style={{ stopColor: PAPER }} />
          <stop offset="0.56" style={{ stopColor: BASE }} />
          <stop offset="0.82" style={{ stopColor: DEEP }} />
          <stop offset="1" style={{ stopColor: BASE }} />
        </linearGradient>
        <linearGradient id={`${id}-sides`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: INK }} stopOpacity="0.28" />
          <stop offset="0.12" style={{ stopColor: INK }} stopOpacity="0" />
          <stop offset="0.88" style={{ stopColor: INK }} stopOpacity="0" />
          <stop offset="1" style={{ stopColor: INK }} stopOpacity="0.3" />
        </linearGradient>
        <pattern id={`${id}-crimp`} width="1.4" height="4" patternUnits="userSpaceOnUse">
          <rect width="0.55" height="4" style={{ fill: INK }} opacity="0.22" />
        </pattern>
        <clipPath id={`${id}-pack`}>
          <path d={outline} />
        </clipPath>
      </defs>

      <path d={outline} fill={`url(#${id}-foil)`} />
      <g clipPath={`url(#${id}-pack)`}>
        {/* Artwork: a band and an emblem in a window. */}
        <polygon points="38,64 82,44 82,58 38,78" style={{ fill: ACCENT }} opacity="0.85" />
        <circle cx="60" cy="50" r="13" style={{ fill: PAPER, stroke: PINE }} strokeWidth="0.8" opacity="0.95" />
        <path d={sparkle(60, 50, 9.5)} style={{ fill: BASE, stroke: PINE }} strokeWidth="0.6" strokeLinejoin="round" />
        <rect x="44" y="80" width="32" height="9" rx="1.8" style={{ fill: PAPER }} opacity="0.88" />
        <PrintBars x={47} y={82} widths={[22, 14]} opacity={0.4} />

        {/* The crimped ends: fine ridges and a crease where they meet the pack. */}
        <rect x="36" y="10" width="48" height="11" fill={`url(#${id}-crimp)`} />
        <rect x="36" y="95" width="48" height="11" fill={`url(#${id}-crimp)`} />
        <path d="M38 21H82M38 95H82" style={{ stroke: INK }} strokeWidth="0.6" opacity="0.3" />
        <path d="M38 21.8H82M38 95.8H82" style={{ stroke: PAPER }} strokeWidth="0.5" opacity="0.6" />

        {/* Foil wrinkles: light where they catch the light, shade behind. */}
        <g fill="none" strokeLinecap="round">
          <path d="M41 30q7 3 13 1.5M66 28q5 4 12 3M42 70q5-2 9 2M70 84q4-4 8-3" style={{ stroke: PAPER }} strokeWidth="0.7" opacity="0.65" />
          <path d="M41 31.2q7 3 13 1.5M70 85.2q4-4 8-3M57 66q6 6 4 12" style={{ stroke: INK }} strokeWidth="0.5" opacity="0.2" />
        </g>
        <rect x="38" y="10" width="44" height="96" fill={`url(#${id}-sides)`} />
        <Wrap clip={`${id}-pack`} />
      </g>
      <path d={outline} fill="none" style={{ stroke: PINE }} strokeWidth="1.4" strokeLinejoin="round" />
    </g>
  );
}

function Tin({ id }: { id: string }) {
  const body = "M30 46V100A30 8 0 0 0 90 100V46Z";
  const band = "M29 36V47A31 8 0 0 0 91 47V36Z";
  return (
    <>
      <defs>
        {/* Brushed metal: bands of light and shade across the curve. */}
        <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: DEEP }} />
          <stop offset="0.12" style={{ stopColor: BASE }} />
          <stop offset="0.26" style={{ stopColor: LIGHT }} />
          <stop offset="0.33" style={{ stopColor: PAPER }} />
          <stop offset="0.42" style={{ stopColor: BASE }} />
          <stop offset="0.7" style={{ stopColor: DEEP }} />
          <stop offset="0.86" style={{ stopColor: BASE }} />
          <stop offset="1" style={{ stopColor: DEEP }} />
        </linearGradient>
        <radialGradient id={`${id}-lid`} cx="0.38" cy="0.35" r="0.75">
          <stop offset="0" style={{ stopColor: PAPER }} />
          <stop offset="0.3" style={{ stopColor: LIGHT }} />
          <stop offset="0.75" style={{ stopColor: BASE }} />
          <stop offset="1" style={{ stopColor: DEEP }} />
        </radialGradient>
        <clipPath id={`${id}-tin`}>
          <path d={`${body}${band}`} />
          <ellipse cx="60" cy="36" rx="31" ry="8" />
        </clipPath>
      </defs>

      <path d={body} fill={`url(#${id}-metal)`} />
      {/* A label wrapped round the tin, curving with it. */}
      <path d="M42 60Q60 64 78 60V86Q60 90 42 86Z" style={{ fill: ACCENT, stroke: PINE }} strokeWidth="0.7" />
      <path d={sparkle(60, 74, 8)} style={{ fill: PAPER, stroke: PINE }} strokeWidth="0.6" strokeLinejoin="round" />
      <path d="M30 94A30 8 0 0 0 90 94" fill="none" style={{ stroke: INK }} strokeWidth="0.7" opacity="0.3" />
      <path d="M30 95.2A30 8 0 0 0 90 95.2" fill="none" style={{ stroke: PAPER }} strokeWidth="0.5" opacity="0.5" />

      {/* The lid: its band, the shadow it casts, then the domed top with an embossed ring. */}
      <path d="M30 47.5A30 8 0 0 0 90 47.5V50.5A30 8 0 0 1 30 50.5Z" style={{ fill: INK }} opacity="0.3" />
      <path d={band} fill={`url(#${id}-metal)`} />
      <ellipse cx="60" cy="36" rx="31" ry="8" fill={`url(#${id}-lid)`} />
      <ellipse cx="60" cy="36" rx="22" ry="5.4" fill="none" style={{ stroke: DEEP }} strokeWidth="0.8" opacity="0.7" />
      <ellipse cx="60" cy="36.8" rx="22" ry="5.4" fill="none" style={{ stroke: PAPER }} strokeWidth="0.6" opacity="0.6" />
      <path d="M29 36A31 8 0 0 1 91 36" fill="none" style={{ stroke: PAPER }} strokeWidth="0.7" opacity="0.7" />

      <Wrap clip={`${id}-tin`} />
      <path d="M29 36V47A31 8 0 0 0 91 47V36A31 8 0 0 0 29 36ZM30 47.6V100A30 8 0 0 0 90 100V47.6" fill="none" style={{ stroke: PINE }} strokeWidth="1.5" strokeLinejoin="round" />
    </>
  );
}

function Blister({ id }: { id: string }) {
  // The backing card, with an oval hanging hole cut out of the top.
  const card = "M30 12H90A4 4 0 0 1 94 16V102A4 4 0 0 1 90 106H30A4 4 0 0 1 26 102V16A4 4 0 0 1 30 12Z M54.5 17A2.5 2.5 0 0 0 54.5 22H65.5A2.5 2.5 0 0 0 65.5 17Z";
  const pack = `M43 38${zigzag(43, 66, 38, 1.6, 9)} V92${zigzag(66, 43, 92, -1.6, 9)} Z`;
  return (
    <>
      <defs>
        <linearGradient id={`${id}-pack`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: PAPER }} />
          <stop offset="0.3" style={{ stopColor: ACCENT }} />
          <stop offset="0.7" style={{ stopColor: "color-mix(in oklab, var(--p-accent) 70%, var(--color-ink))" }} />
          <stop offset="1" style={{ stopColor: ACCENT }} />
        </linearGradient>
        <radialGradient id={`${id}-coin`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" style={{ stopColor: "var(--color-butter)" }} />
          <stop offset="0.6" style={{ stopColor: "var(--color-caramel)" }} />
          <stop offset="1" style={{ stopColor: "var(--color-caramel-deep)" }} />
        </radialGradient>
        <clipPath id={`${id}-bubble`}>
          <rect x="33" y="30" width="54" height="70" rx="6" />
        </clipPath>
      </defs>

      <path d={card} fillRule="evenodd" style={{ fill: BASE }} />
      <path d={card} fillRule="evenodd" fill={`url(#${id}-light)`} />
      <rect x="26" y="96" width="68" height="6" style={{ fill: DEEP }} />
      <PrintBars x={30} y={24.5} widths={[18]} fill={PAPER} opacity={0.6} />

      {/* Inside the bubble: a pack and a coin, sitting on the card. */}
      <rect x="35" y="33" width="54" height="70" rx="6" style={{ fill: INK }} opacity="0.12" />
      <g transform="rotate(-6 54 65)">
        <path d={pack} fill={`url(#${id}-pack)`} style={{ stroke: PINE }} strokeWidth="0.8" strokeLinejoin="round" />
        <circle cx="54.5" cy="58" r="6.5" style={{ fill: PAPER, stroke: PINE }} strokeWidth="0.6" />
        <path d={sparkle(54.5, 58, 4.6)} style={{ fill: BASE }} />
      </g>
      <circle cx="75" cy="82" r="8" fill={`url(#${id}-coin)`} style={{ stroke: PINE }} strokeWidth="0.7" />
      <circle cx="75" cy="82" r="5.4" fill="none" style={{ stroke: "var(--color-caramel-deep)" }} strokeWidth="0.6" />

      {/* The clear plastic: a faint fill, a flat rim round it and bright edges. */}
      <rect x="31" y="28" width="58" height="74" rx="7" fill="none" style={{ stroke: PAPER }} strokeWidth="0.9" opacity="0.7" />
      <rect x="33" y="30" width="54" height="70" rx="6" style={{ fill: PAPER, stroke: PINE }} fillOpacity="0.16" strokeWidth="0.7" />
      <g clipPath={`url(#${id}-bubble)`}>
        <path d="M37.5 36V92" style={{ stroke: PAPER }} strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />
        <path d="M82.5 40V60" style={{ stroke: PAPER }} strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
        <Wrap clip={`${id}-bubble`} />
      </g>
      <path d={card} fillRule="evenodd" fill="none" style={{ stroke: PINE }} strokeWidth="1.5" strokeLinejoin="round" />
    </>
  );
}

const drawings: Record<SealedKind, (props: { id: string }) => ReactNode> = {
  "booster-box": BoosterBox,
  "japanese-box": JapaneseBox,
  "elite-trainer-box": EliteTrainerBox,
  "booster-pack": BoosterPack,
  tin: Tin,
  blister: Blister,
};

interface SealedProductArtProps {
  kind: SealedKind;
  palette: ProductPalette;
  className?: string;
}

export function SealedProductArt({ kind, palette, className }: SealedProductArtProps) {
  // SVG ids must be unique on the page, and the same drawing can appear twice.
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const colours = palettes[palette];
  const style = {
    "--p-base": colours.base,
    "--p-deep": colours.deep,
    "--p-light": colours.light,
    "--p-accent": colours.accent,
  } as CSSProperties;
  const Drawing = drawings[kind];
  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
      className={cn(styles.art, className)}
      style={style}
    >
      <defs>
        <FaceLight id={id} />
      </defs>
      <Ground id={id} rx={kind === "booster-pack" ? 26 : 42} />
      <Drawing id={id} />
    </svg>
  );
}
