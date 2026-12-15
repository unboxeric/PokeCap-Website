/**
 * Sticker-style illustrations for the action pages (sell, buy, schedule,
 * contact, guides, sign-in). Server Components: plain inline SVG in token
 * colours, no JavaScript sent to the browser.
 *
 * Every piece here is decoration only (aria-hidden): the meaning always lives
 * in the text next to it. Entrances play once (see action-art.module.css) and
 * stop for people who ask for reduced motion.
 *
 * Props, for every piece: `className` sets the size and placement.
 * ActionDivider also takes `tone` ("pine" or "cocoa") for its line colour.
 */
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import styles from "./action-art.module.css";

interface ArtProps {
  className?: string;
}

/** A four-point sparkle centred on 0,0, about 20 units across. */
const SPARKLE = "M0 -10C1 -2 2 -1 10 0C2 1 1 2 0 10C-1 2-2 1-10 0C-2-1-1-2 0-10Z";

function Sparkle({ x, y, scale = 1, fill = "fill-butter" }: { x: number; y: number; scale?: number; fill?: string }) {
  return (
    <path
      d={SPARKLE}
      transform={`translate(${x} ${y}) scale(${scale})`}
      className={cn(fill, "stroke-pine")}
      strokeWidth={2.5 / scale}
      strokeLinejoin="round"
    />
  );
}

/**
 * A section divider: a hand-drawn wavy line either side of three little
 * bottle caps. Stretches to any width; the caps never distort.
 */
export function ActionDivider({ className, tone = "pine" }: ArtProps & { tone?: "pine" | "cocoa" }) {
  const stroke = tone === "cocoa" ? "stroke-cocoa" : "stroke-pine";
  const wave = (
    <svg viewBox="0 0 200 16" preserveAspectRatio="none" className="h-4 min-w-0 flex-1" aria-hidden="true">
      <path
        d="M0 8 Q12.5 0 25 8 T50 8 T75 8 T100 8 T125 8 T150 8 T175 8 T200 8"
        fill="none"
        className={cn(stroke, "opacity-60")}
        strokeWidth={2.5}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        strokeDasharray="1 7"
      />
    </svg>
  );
  return (
    <div aria-hidden="true" className={cn("flex items-center gap-4", className)}>
      {wave}
      <svg viewBox="0 0 96 32" className="h-8 w-24 shrink-0">
        {[
          { x: 16, fill: "fill-aqua" },
          { x: 48, fill: "fill-butter" },
          { x: 80, fill: "fill-caramel" },
        ].map(({ x, fill }) => (
          <g key={x} transform={`translate(${x} 16)`}>
            <circle r={11} className={cn(fill, stroke)} strokeWidth={2.5} strokeDasharray="3 1.6" />
            <circle r={6} className="fill-paper/70" />
          </g>
        ))}
      </svg>
      {wave}
    </div>
  );
}

/** /buy: a show table with cards standing on it, and a map pin dropping in. No real map, no address. */
export function ShowTableArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 280 230" className={className} aria-hidden="true" focusable="false">
      {/* ground shadow */}
      <ellipse cx="140" cy="214" rx="118" ry="10" className="fill-pine/15" />
      {/* the awning */}
      <path d="M38 62h204l-10 30H48z" className="fill-paper stroke-pine" strokeWidth="3" strokeLinejoin="round" />
      {[0, 1, 2, 3, 4, 5].map((stripe) => (
        <path
          key={stripe}
          d={`M${38 + stripe * 34} 62h17l-1.7 30h-17z`}
          className="fill-lagoon"
          transform={`translate(${stripe * -1.6} 0)`}
        />
      ))}
      <path
        d="M48 92q11.5 14 23 0q11.5 14 23 0q11.5 14 23 0q11.5 14 23 0q11.5 14 23 0q11.5 14 23 0q11.5 14 23 0q11.5 14 23 0"
        className="fill-paper stroke-pine"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* poles */}
      <path d="M52 100v108M228 100v108" className="stroke-pine" strokeWidth="5" strokeLinecap="round" />
      {/* cards standing on the table */}
      {[
        { x: 70, r: -8, fill: "fill-aqua" },
        { x: 102, r: -3, fill: "fill-butter" },
        { x: 134, r: 2, fill: "fill-bluebell" },
        { x: 166, r: 6, fill: "fill-mist" },
      ].map((card) => (
        <g key={card.x} transform={`rotate(${card.r} ${card.x + 15} 160)`}>
          <rect
            x={card.x}
            y="118"
            width="30"
            height="42"
            rx="4"
            className={cn(card.fill, "stroke-pine")}
            strokeWidth="2.5"
          />
          <rect x={card.x + 5} y="123" width="20" height="16" rx="2" className="fill-paper/80" />
          <path
            d={`M${card.x + 6} 146h18M${card.x + 6} 152h12`}
            className="stroke-pine/50"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      ))}
      {/* a little stack of boxes */}
      <rect x="200" y="132" width="26" height="28" rx="3" className="fill-caramel stroke-cocoa" strokeWidth="2.5" />
      <rect x="204" y="120" width="20" height="14" rx="3" className="fill-butter stroke-cocoa" strokeWidth="2.5" />
      {/* the table and its cloth */}
      <path d="M40 160h200v14H40z" className="fill-caramel stroke-cocoa" strokeWidth="3" strokeLinejoin="round" />
      <path
        d="M46 174h188v30q-11 -8 -23.5 0q-11.75 -8 -23.5 0q-11.75 -8 -23.5 0q-11.75 -8 -23.5 0q-11.75 -8 -23.5 0q-11.75 -8 -23.5 0q-11.75 -8 -23.5 0q-11.75 -8 -23.5 0z"
        className="fill-teal stroke-pine"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="140" cy="188" r="9" className="fill-butter stroke-pine" strokeWidth="2.5" strokeDasharray="3 1.6" />
      {/* the map pin, dropping in */}
      <g className={styles.pinDrop}>
        <path
          d="M140 6c-17 0-30 13-30 29 0 22 30 50 30 50s30-28 30-50c0-16-13-29-30-29z"
          className="fill-berry stroke-pine"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <circle cx="140" cy="35" r="11" className="fill-paper stroke-pine" strokeWidth="3" />
        <path d="M124 20q5-7 12-8" className="stroke-paper/80" strokeWidth="4" strokeLinecap="round" fill="none" />
      </g>
      <Sparkle x={36} y={30} scale={0.9} />
      <Sparkle x={250} y={40} scale={0.7} fill="fill-aqua" />
    </svg>
  );
}

/** /schedule: a strip of calendar tiles popping up, one marked with a star. Shows no real dates. */
export function CalendarStripArt({ className }: ArtProps) {
  const tops = ["fill-aqua", "fill-butter", "fill-bluebell", "fill-lagoon", "fill-aqua", "fill-caramel", "fill-butter"];
  return (
    <svg viewBox="0 0 300 150" className={className} aria-hidden="true" focusable="false">
      <path d="M8 128h284" className="stroke-pine/25" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 8" />
      {tops.map((top, index) => {
        const x = 10 + index * 41;
        const big = index === 4;
        const y = big ? 22 : 48 + (index % 2) * 8;
        const h = big ? 96 : 66;
        const style = { animationDelay: `${180 + index * 70}ms` } as CSSProperties;
        return (
          <g key={index} className={styles.tilePop} style={style}>
            <rect
              x={x}
              y={y}
              width="36"
              height={h}
              rx="7"
              className={cn(big ? "fill-butter" : "fill-paper", "stroke-pine")}
              strokeWidth="3"
            />
            <path d={`M${x + 1.5} ${y + 16}h33v-9a5.5 5.5 0 0 0-5.5-5.5h-22a5.5 5.5 0 0 0-5.5 5.5z`} className={top} />
            <path d={`M${x} ${y + 17}h36`} className="stroke-pine" strokeWidth="3" />
            {big ? (
              <path
                d={SPARKLE}
                transform={`translate(${x + 18} ${y + 55}) scale(1.25)`}
                className="fill-berry stroke-pine"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            ) : (
              <g className="fill-pine/30">
                <circle cx={x + 11} cy={y + 32} r="3" />
                <circle cx={x + 25} cy={y + 32} r="3" />
                <circle cx={x + 11} cy={y + 46} r="3" />
              </g>
            )}
          </g>
        );
      })}
      <Sparkle x={288} y={18} scale={0.75} />
      <Sparkle x={14} y={24} scale={0.6} fill="fill-aqua" />
    </svg>
  );
}

/** /contact: a round-topped post box with a letter dropping in. */
export function MailboxArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 220 220" className={className} aria-hidden="true" focusable="false">
      <ellipse cx="110" cy="206" rx="70" ry="8" className="fill-pine/15" />
      <rect x="100" y="150" width="20" height="56" rx="3" className="fill-caramel stroke-cocoa" strokeWidth="3" />
      <path
        d="M52 150V92a58 58 0 0 1 116 0v58z"
        className="fill-lagoon stroke-pine"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M66 78a46 46 0 0 1 30-30"
        className="stroke-paper/70"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <rect x="76" y="96" width="68" height="11" rx="5.5" className="fill-ink stroke-pine" strokeWidth="3" />
      <circle cx="110" cy="130" r="10" className="fill-butter stroke-pine" strokeWidth="3" strokeDasharray="3 1.8" />
      {/* the flag */}
      <path d="M168 128h14V84" className="stroke-pine" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M182 84h22v18h-22z" className="fill-berry stroke-pine" strokeWidth="3" strokeLinejoin="round" />
      {/* the letter */}
      <g className={styles.letterDrop}>
        <g transform="rotate(-8 110 70)">
          <rect x="84" y="50" width="52" height="36" rx="5" className="fill-paper stroke-pine" strokeWidth="3" />
          <path d="M86 53l24 18 24-18" className="stroke-pine" strokeWidth="3" fill="none" strokeLinejoin="round" />
          <circle cx="126" cy="78" r="4" className="fill-berry" />
        </g>
      </g>
      <Sparkle x={34} y={56} scale={0.85} />
      <Sparkle x={190} y={40} scale={0.6} fill="fill-aqua" />
    </svg>
  );
}

/** /guides: a shelf of guides and card boxes, with a bottle cap for a bookend. */
export function ShelfArt({ className }: ArtProps) {
  const spines = [
    { x: 30, w: 22, h: 92, fill: "fill-lagoon", r: 0 },
    { x: 54, w: 18, h: 78, fill: "fill-butter", r: 0 },
    { x: 74, w: 26, h: 100, fill: "fill-aqua", r: 0 },
    { x: 102, w: 20, h: 84, fill: "fill-caramel", r: 0 },
    { x: 128, w: 22, h: 88, fill: "fill-bluebell", r: 14 },
  ];
  return (
    <svg viewBox="0 0 260 180" className={className} aria-hidden="true" focusable="false">
      {spines.map((spine, index) => (
        <g
          key={spine.x}
          className={styles.tilePop}
          style={{ animationDelay: `${150 + index * 80}ms` } as CSSProperties}
        >
          <g transform={`rotate(${spine.r} ${spine.x} 150)`}>
            <rect
              x={spine.x}
              y={150 - spine.h}
              width={spine.w}
              height={spine.h}
              rx="4"
              className={cn(spine.fill, "stroke-pine")}
              strokeWidth="3"
            />
            <path
              d={`M${spine.x + 4} ${165 - spine.h}h${spine.w - 8}M${spine.x + 4} ${135}h${spine.w - 8}`}
              className="stroke-pine/60"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
        </g>
      ))}
      {/* a card box lying flat, with a card standing in front */}
      <rect x="168" y="124" width="58" height="26" rx="4" className="fill-mist stroke-pine" strokeWidth="3" />
      <rect
        x="176"
        y="72"
        width="34"
        height="48"
        rx="4"
        className="fill-paper stroke-pine"
        strokeWidth="3"
        transform="rotate(6 193 120)"
      />
      <rect x="181" y="78" width="24" height="18" rx="2" className="fill-aqua" transform="rotate(6 193 120)" />
      {/* bottle cap bookend */}
      <g transform="translate(236 130)">
        <circle r="18" className="fill-caramel stroke-cocoa" strokeWidth="3" strokeDasharray="4 2" />
        <circle r="10" className="fill-butter" />
      </g>
      {/* the shelf */}
      <rect x="14" y="150" width="236" height="12" rx="4" className="fill-caramel stroke-cocoa" strokeWidth="3" />
      <path d="M40 162v12M224 162v12" className="stroke-cocoa" strokeWidth="5" strokeLinecap="round" />
      <Sparkle x={22} y={40} scale={0.8} />
      <Sparkle x={160} y={30} scale={0.6} fill="fill-aqua" />
    </svg>
  );
}

/**
 * /sign-in: the door to the back room. Under a pointer the door swings open
 * a little, which needs a parent with the `doorFrame` class (see doorFrameClass).
 */
export function BackDoorArt({ className }: ArtProps) {
  return (
    <svg viewBox="0 0 180 200" className={className} aria-hidden="true" focusable="false">
      <ellipse cx="90" cy="190" rx="70" ry="7" className="fill-pine/15" />
      {/* light from the back room */}
      <rect x="44" y="24" width="92" height="162" rx="8" className="fill-butter stroke-pine" strokeWidth="3.5" />
      <path d="M56 186l-30 10h128l-30-10z" className="fill-butter/70" />
      <g className={styles.door}>
        <rect x="44" y="24" width="92" height="162" rx="8" className="fill-caramel stroke-cocoa" strokeWidth="3.5" />
        <rect x="56" y="38" width="68" height="56" rx="6" className="fill-caramel stroke-cocoa/70" strokeWidth="2.5" />
        <rect x="56" y="104" width="68" height="68" rx="6" className="fill-caramel stroke-cocoa/70" strokeWidth="2.5" />
        <circle cx="122" cy="108" r="6" className="fill-butter stroke-cocoa" strokeWidth="2.5" />
        {/* a plaque, drawn as lines rather than words */}
        <rect x="66" y="54" width="48" height="22" rx="4" className="fill-paper stroke-cocoa" strokeWidth="2.5" />
        <path d="M74 62h32M78 69h24" className="stroke-cocoa/60" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <Sparkle x={26} y={40} scale={0.8} />
      <Sparkle x={158} y={64} scale={0.6} fill="fill-aqua" />
    </svg>
  );
}

/** Class for the element that should open BackDoorArt's door when hovered. */
export const doorFrameClass = styles.doorFrame;

/** Classes for tiles: a lift with a wiggling badge, a foil sweep, a binder page. */
export const tileClass = styles.tile;
export const wiggleClass = styles.wiggle;
export const foilClass = styles.foil;
export const binderClass = styles.binder;
/** The card-into-sleeve slide used on /sell. */
export const slideInClass = styles.slideIn;
