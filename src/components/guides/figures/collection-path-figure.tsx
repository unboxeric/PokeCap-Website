import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDownIcon, ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

/**
 * The infographic at the foot of /guides: what to do with a pile of Pokémon
 * cards, in five steps, each drawn as a small sketch and linked to the guide
 * that goes into detail.
 *
 *   1 handle with care, 2 find the set and number, 3 check the condition,
 *   4 sleeve, then toploader, 5 choose what comes next
 *
 * The words of each step repeat what its guide already says, so keep them in
 * step if a guide changes. The sketches are our own and copy no real card;
 * they are hidden from screen readers, because the numbered list says the same
 * thing in words.
 */

/** Stroke settings every sketch shares, so they read as one set. */
const LINE = {
  className: "stroke-pine",
  strokeWidth: 2.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** A plain card shape: coloured border, paper face, a picture field and two text bars. */
function SketchCard({
  x,
  y,
  width = 34,
  height = 47,
  rotate = 0,
  border = "fill-butter",
}: {
  x: number;
  y: number;
  width?: number;
  height?: number;
  rotate?: number;
  border?: string;
}) {
  const inset = width * 0.1;
  return (
    <g transform={`rotate(${rotate} ${x + width / 2} ${y + height / 2})`}>
      <rect x={x} y={y} width={width} height={height} rx="3.5" {...LINE} className={cn(LINE.className, border)} />
      <rect
        x={x + inset}
        y={y + inset}
        width={width - inset * 2}
        height={height * 0.42}
        rx="1.5"
        className="fill-lagoon stroke-pine"
        strokeWidth="1.5"
      />
      <rect x={x + inset} y={y + height * 0.62} width={width * 0.62} height="2.4" rx="1.2" className="fill-ink/25" />
      <rect x={x + inset} y={y + height * 0.72} width={width * 0.45} height="2.4" rx="1.2" className="fill-ink/25" />
    </g>
  );
}

/** 1: a card held lightly by its two side edges, with a crossed-out water drop (do not clean it). */
function HandleSketch() {
  return (
    <>
      <SketchCard x={43} y={20} />
      {/* Two fingertips, touching the edges only. */}
      <ellipse cx="38" cy="45" rx="8" ry="6" {...LINE} className={cn(LINE.className, "fill-cream")} />
      <ellipse cx="82" cy="45" rx="8" ry="6" {...LINE} className={cn(LINE.className, "fill-cream")} />
      <path d="M24 45h6M90 45h6" {...LINE} fill="none" strokeDasharray="0.1 5" />
      {/* No water, no cleaning. */}
      <g transform="translate(96 62)">
        <circle r="11" className="fill-paper stroke-berry" strokeWidth="2.5" />
        <path d="M0 -6c3 4 4.5 6 4.5 8.2a4.5 4.5 0 0 1-9 0C-4.5 0-3-2 0-6z" className="fill-aqua stroke-pine" strokeWidth="1.6" />
        <path d="M-7.5 7.5l15-15" className="stroke-berry" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </>
  );
}

/** 2: a card with its bottom row circled and pulled out into a tag: set code, number, rarity star. */
function IdentifySketch() {
  return (
    <>
      <SketchCard x={18} y={16} width={40} height={56} border="fill-mist" />
      {/* The row along the bottom of the card. */}
      <rect x="22" y="61" width="5" height="5" rx="1" className="fill-ink" />
      <rect x="29" y="62.2" width="15" height="2.6" rx="1.3" className="fill-ink/60" />
      <rect x="19.5" y="58.5" width="28" height="10" rx="4" fill="none" {...LINE} strokeWidth="2" strokeDasharray="3 3" />
      <path d="M48 63c10 0 12-20 22-20" fill="none" {...LINE} strokeWidth="2" />
      {/* The tag that reads it out. */}
      <g className="font-display" fontWeight="700">
        <rect x="68" y="30" width="44" height="26" rx="8" {...LINE} className={cn(LINE.className, "fill-paper")} />
        <rect x="73" y="35.5" width="7" height="7" rx="1.5" className="fill-ink" />
        <text x="83" y="42" fontSize="8" className="fill-ink">
          012
        </text>
        <text x="73" y="52" fontSize="7" className="fill-ink-soft">
          /100 ★
        </text>
      </g>
    </>
  );
}

/** 3: a magnifying glass over a card's corner, under a bright lamp. */
function ConditionSketch() {
  return (
    <>
      <SketchCard x={20} y={26} width={38} height={52} rotate={-8} border="fill-butter" />
      {/* Light from above. */}
      <circle cx="98" cy="16" r="6" className="fill-caramel stroke-pine" strokeWidth="2" />
      <path d="M98 4v-2M110 16h2M106.5 7.5l1.5-1.5M89.5 7.5L88 6" {...LINE} strokeWidth="2" fill="none" />
      {/* The glass over the top right corner. */}
      <circle cx="58" cy="32" r="15" {...LINE} strokeWidth="3" className={cn(LINE.className, "fill-aqua/55")} />
      <path d="M50 26a10 10 0 0 1 8-4" fill="none" className="stroke-paper" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M68 42l13 13" {...LINE} strokeWidth="6" fill="none" />
      <path d="M68 42l13 13" className="stroke-caramel" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      {/* Corners, edges, surface: three things to check, each ticked off. */}
      {[0, 1, 2].map((row) => (
        <g key={row} transform={`translate(101 ${50 + row * 12})`}>
          <rect x="-6" y="-4.5" width="9" height="9" rx="2" className="fill-paper stroke-pine" strokeWidth="1.8" />
          <path d="M-3.8 0l2 2.2 3.4-4.2" fill="none" className="stroke-leaf" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="6" y="-1.3" width={[16, 12, 18][row]} height="2.6" rx="1.3" className="fill-ink/35" />
        </g>
      ))}
    </>
  );
}

/** 4: bare card, then in a soft sleeve, then in a rigid toploader, with arrows between. */
function ProtectSketch() {
  return (
    <>
      <SketchCard x={6} y={28} width={24} height={34} border="fill-butter" />
      <path d="M34 45h7m-3-3.5l3.5 3.5-3.5 3.5" fill="none" {...LINE} strokeWidth="2" />
      {/* In a soft sleeve: a thin clear pocket a little bigger than the card. */}
      <SketchCard x={48} y={29} width={24} height={34} border="fill-butter" />
      <rect x="45" y="24" width="30" height="41" rx="3" className="fill-paper/40 stroke-pine" strokeWidth="1.5" />
      <path d="M48 27l6 0" className="stroke-paper" strokeWidth="2" strokeLinecap="round" />
      <path d="M79 45h7m-3-3.5l3.5 3.5-3.5 3.5" fill="none" {...LINE} strokeWidth="2" />
      {/* In a toploader: rigid, thick, open at the top. */}
      <rect x="89" y="18" width="34" height="50" rx="3" className="fill-aqua/60 stroke-pine" strokeWidth="3" />
      <path d="M92 18h28" className="stroke-aqua" strokeWidth="3.5" />
      <SketchCard x={94} y={29} width={24} height={34} border="fill-butter" />
      <rect x="92" y="25" width="28" height="41" rx="2.5" className="fill-paper/40 stroke-pine" strokeWidth="1.2" />
    </>
  );
}

/** 5: a signpost with three ways to go. */
function DecideSketch() {
  const boards = [
    { word: "Keep", y: 16, x: 30, flip: true, tone: "fill-mist" },
    { word: "Grade", y: 38, x: 60, flip: false, tone: "fill-aqua" },
    { word: "Sell", y: 60, x: 30, flip: true, tone: "fill-caramel" },
  ];
  return (
    <>
      <path d="M60 10v74" {...LINE} strokeWidth="4" fill="none" />
      <path d="M44 84h32" {...LINE} strokeWidth="3" fill="none" />
      <g className="font-display" fontSize="9" fontWeight="700">
        {boards.map((board) => {
          // A board is a box with a pointed end, pointing left (flip) or right.
          const left = board.flip ? board.x - 18 : board.x;
          const right = left + 48;
          const top = board.y;
          const bottom = board.y + 16;
          const mid = board.y + 8;
          const path = board.flip
            ? `M${left + 8} ${top}H${right}V${bottom}H${left + 8}L${left} ${mid}Z`
            : `M${left} ${top}H${right - 8}L${right} ${mid}L${right - 8} ${bottom}H${left}Z`;
          return (
            <g key={board.word}>
              <path d={path} {...LINE} strokeWidth="2.2" className={cn(LINE.className, board.tone)} />
              <text
                x={board.flip ? left + 28 : left + 20}
                y={mid + 3.2}
                textAnchor="middle"
                className="fill-ink"
              >
                {board.word}
              </text>
            </g>
          );
        })}
      </g>
    </>
  );
}

interface PathStep {
  title: string;
  detail: string;
  href: string;
  /** The link's words: the guide's name, so each link says where it goes. */
  linkLabel: string;
  sketch: ReactNode;
  /** The wash behind the sketch. */
  tone: string;
}

const STEPS: readonly PathStep[] = [
  {
    title: "Handle with care",
    detail: "Hold cards by the edges with clean, dry hands. Do not clean, flatten or band them, and leave anything sealed shut.",
    href: "/guides/old-pokemon-cards",
    linkLabel: "Found your old cards? Start here",
    sketch: <HandleSketch />,
    tone: "bg-sky",
  },
  {
    title: "Find the set and number",
    detail: "The set mark, collector number and rarity mark are printed on the card. Write them down as you go.",
    href: "/guides/identify-a-pokemon-card",
    linkLabel: "Find a card's set and number",
    sketch: <IdentifySketch />,
    tone: "bg-butter",
  },
  {
    title: "Check the condition",
    detail: "Under a bright light, look at the corners, edges and surface, front and back.",
    href: "/condition-guide",
    linkLabel: "Card condition guide",
    sketch: <ConditionSketch />,
    tone: "bg-mist",
  },
  {
    title: "Sleeve, then toploader",
    detail: "A soft sleeve first, so the card cannot scratch, then a rigid toploader for the ones that matter.",
    href: "/guides/store-and-ship-pokemon-cards",
    linkLabel: "Store, pack and ship cards",
    sketch: <ProtectSketch />,
    tone: "bg-foam",
  },
  {
    title: "Choose what comes next",
    detail: "Keep them, have the best graded, or sell. Each way trades time against price.",
    href: "/guides/where-to-sell-pokemon-cards",
    linkLabel: "Where to sell Pokémon cards",
    sketch: <DecideSketch />,
    tone: "bg-cream",
  },
];

export function CollectionPathFigure({ className }: { className?: string }) {
  return (
    <section aria-labelledby="collection-path-heading" className={cn("sticker scroll-mt-28 p-5 sm:p-8", className)}>
      <h2 id="collection-path-heading" className="display-md">
        Found some cards? The whole path on one page
      </h2>
      <p className="prose-measure mt-3 text-ink-soft">
        Five steps from a box of cards to a decision. Each one has a guide that goes into more detail.
      </p>

      <ol className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-5 lg:gap-6">
        {STEPS.map((step, index) => {
          const last = index === STEPS.length - 1;
          return (
            <li
              key={step.href}
              className="relative grid grid-cols-[7.5rem_1fr] items-start gap-4 sm:grid-cols-[10rem_1fr] lg:flex lg:flex-col lg:gap-3"
            >
              <div className="relative w-full">
                <div className={cn("overflow-hidden rounded-2xl border-2 border-pine", step.tone)}>
                  <svg
                    viewBox="0 0 128 90"
                    aria-hidden="true"
                    focusable="false"
                    className="block aspect-[128/90] w-full overflow-visible"
                  >
                    {step.sketch}
                  </svg>
                </div>
                {/* The step number, as a bottle-cap badge on the sketch's corner. */}
                <span
                  aria-hidden="true"
                  className="absolute -top-2.5 -left-2.5 flex size-9 items-center justify-center rounded-full border-2 border-pine bg-caramel font-display text-base leading-none font-bold text-ink shadow-sticker-sm"
                >
                  {index + 1}
                </span>
                {/* An arrow on to the next step: across on wide screens. */}
                {last ? null : (
                  <ArrowRightIcon
                    aria-hidden="true"
                    weight="bold"
                    className="absolute top-1/2 -right-[1.2rem] hidden size-5 -translate-y-1/2 text-teal-deep lg:block"
                  />
                )}
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <h3 className="display-sm">
                  <span className="sr-only">Step {index + 1}: </span>
                  {step.title}
                </h3>
                <p className="text-[0.95rem] text-ink-soft">{step.detail}</p>
                <Link href={step.href} className="link mt-auto self-start text-[0.95rem] font-semibold">
                  {step.linkLabel}
                </Link>
              </div>
              {/* An arrow on to the next step: down on narrow screens. */}
              {last ? null : (
                <ArrowDownIcon
                  aria-hidden="true"
                  weight="bold"
                  className="col-start-1 -my-2 size-5 justify-self-center text-teal-deep lg:hidden"
                />
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
