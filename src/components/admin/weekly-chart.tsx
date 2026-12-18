"use client";

/**
 * A compact line chart of one series against a baseline: the part of the line
 * above the baseline is drawn in leaf green, the part below in berry red,
 * with a soft fill between the line and the baseline.
 *
 * The idea is adapted from the "Profit/Loss Line" chart in Bklit UI
 * (https://github.com/bklit/bklit-ui, packages/ui/src/charts/profit-loss-line.tsx,
 * MIT License, Copyright (c) 2026 uixmat): ONE continuous path is drawn twice,
 * each copy clipped to one side of the baseline, so the colour changes
 * exactly where the line crosses it.
 *
 * Adapted for PokeCap. No Bklit code is vendored: their chart needs their
 * whole time-series core and d3, which this site does not use. What is
 * different here:
 *   - the baseline is the average of the series, not zero;
 *   - plain SVG sized from the element's own width (a ResizeObserver);
 *   - PokeCap colour tokens; no entrance animation, and the only movement
 *     (the tooltip gliding) stops under prefers-reduced-motion;
 *   - keyboard and screen reader access, which the original leaves out:
 *     a slider steps through the weeks and reads each one out;
 *   - above and below are never told apart by colour alone: the dashed
 *     average line is labelled, points above it are solid and points below
 *     it are hollow, and the tooltip says which side a week is on.
 * The summary sentence, the legend and the table of the same numbers live in
 * weekly-requests.tsx.
 */

import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { cn, plural } from "@/lib/utils";

export interface ChartPoint {
  /** The seven days in words, for example "Dec 9 to 15". */
  label: string;
  /** A short label for the axis: the last of the seven days, for example "Dec 15". */
  tick: string;
  count: number;
  /** Which side of the average this week is on. */
  side: "above" | "below" | "level";
}

interface WeeklyChartProps {
  points: readonly ChartPoint[];
  average: number;
  /** The average as written elsewhere on the page, for example "2.5". */
  averageText: string;
  /** What is being counted, singular: "sell request". */
  noun: string;
  className?: string;
}

const HEIGHT = 232;
/** The right-hand margin is wide enough for the name and number of the average line. */
const MARGIN = { top: 18, right: 62, bottom: 30, left: 34 };
/** The width assumed until the element has been measured (and when JavaScript is off). */
const FALLBACK_WIDTH = 640;

/** A round number of steps for the left-hand scale: 1, 2, 5, 10, 20, 50 ... */
function niceStep(max: number, steps: number): number {
  const rough = Math.max(1, max / steps);
  const power = 10 ** Math.floor(Math.log10(rough));
  const candidates = [1, 2, 5, 10].map((multiple) => multiple * power);
  return candidates.find((candidate) => candidate >= rough) ?? 10 * power;
}

const SIDE_WORDS = {
  above: "above the average",
  below: "below the average",
  level: "level with the average",
} as const;

export function WeeklyChart({ points, average, averageText, noun, className }: WeeklyChartProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(FALLBACK_WIDTH);
  const [hovered, setHovered] = useState<number | null>(null);
  const [stepped, setStepped] = useState(points.length - 1);
  const [focused, setFocused] = useState(false);
  const ids = useId();

  // Draw at the element's real width, so the lettering stays the same size on a phone and on a desktop.
  useEffect(() => {
    const element = frame.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const next = Math.round(entries[0]?.contentRect.width ?? 0);
      if (next > 0) setWidth(next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const count = points.length;
  const innerWidth = Math.max(1, width - MARGIN.left - MARGIN.right);
  const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const plotBottom = MARGIN.top + innerHeight;

  const highest = Math.max(1, ...points.map((point) => point.count));
  const step = niceStep(highest, 4);
  const top = Math.max(step, Math.ceil(highest / step) * step);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);

  const x = (index: number) => MARGIN.left + (count > 1 ? (index / (count - 1)) * innerWidth : innerWidth / 2);
  const y = (value: number) => MARGIN.top + innerHeight * (1 - value / top);
  const baseline = y(average);

  const line = points.map((point, index) => `${index === 0 ? "M" : "L"}${x(index)} ${y(point.count)}`).join(" ");
  // The same line, closed along the baseline, for the soft fill.
  const area = `${line} L${x(count - 1)} ${baseline} L${x(0)} ${baseline} Z`;

  // Fewer date labels when there is less room. Counted back from the newest week, so that one is always labelled.
  const labelEvery = innerWidth / count < 44 ? 3 : innerWidth / count < 66 ? 2 : 1;

  const active = hovered ?? (focused ? stepped : null);
  const activePoint = active === null ? null : points[active];

  function indexAt(event: PointerEvent<HTMLDivElement>): number {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left - MARGIN.left) / innerWidth;
    return Math.min(count - 1, Math.max(0, Math.round(ratio * (count - 1))));
  }

  const aboveClip = `${ids}-above`;
  const belowClip = `${ids}-below`;
  const valueText = (point: ChartPoint) => `${point.label}: ${plural(point.count, noun)}, ${SIDE_WORDS[point.side]}`;

  return (
    <div
      ref={frame}
      className={cn(
        "relative touch-pan-y rounded-xl select-none has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-4 has-[input:focus-visible]:outline-ink",
        className,
      )}
      onPointerMove={(event) => setHovered(indexAt(event))}
      onPointerDown={(event) => setHovered(indexAt(event))}
      // A finger has no "hover", so on touch the last week touched stays shown.
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setHovered(null);
      }}
    >
      {/* The picture is described by the sentence, legend and table around it, and stepped through with the slider below. */}
      <svg
        aria-hidden="true"
        width="100%"
        height={HEIGHT}
        viewBox={`0 0 ${width} ${HEIGHT}`}
        className="block overflow-visible"
      >
        <defs>
          <clipPath id={aboveClip}>
            <rect x={0} y={0} width={width} height={Math.max(0, baseline)} />
          </clipPath>
          <clipPath id={belowClip}>
            <rect x={0} y={baseline} width={width} height={Math.max(0, HEIGHT - baseline)} />
          </clipPath>
        </defs>

        {/* Scale lines and their numbers: quiet, so the data is the loudest thing. */}
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={MARGIN.left}
              x2={width - MARGIN.right}
              y1={y(tick)}
              y2={y(tick)}
              className="stroke-pine/15"
              strokeWidth={1}
            />
            <text
              x={MARGIN.left - 8}
              y={y(tick)}
              dy="0.32em"
              textAnchor="end"
              className="fill-ink-soft text-[0.75rem] tabular-nums"
            >
              {tick}
            </text>
          </g>
        ))}

        {points.map((point, index) =>
          (count - 1 - index) % labelEvery === 0 ? (
            <text
              key={point.label}
              x={x(index)}
              y={plotBottom + 20}
              textAnchor="middle"
              className="fill-ink-soft text-[0.75rem]"
            >
              {point.tick}
            </text>
          ) : null,
        )}

        {/* Soft fill between the line and the average, one colour each side. */}
        <path d={area} clipPath={`url(#${aboveClip})`} className="fill-leaf/15" />
        <path d={area} clipPath={`url(#${belowClip})`} className="fill-berry/15" />

        {/* The average: a dashed reference line that carries its own name and number. */}
        <line
          x1={MARGIN.left}
          x2={width - MARGIN.right}
          y1={baseline}
          y2={baseline}
          className="stroke-ink-soft"
          strokeWidth={1.5}
          strokeDasharray="6 4"
        />

        {/* One line, drawn twice: the copy above the average in leaf, the copy below it in berry. */}
        <path
          d={line}
          clipPath={`url(#${aboveClip})`}
          fill="none"
          className="stroke-leaf"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={line}
          clipPath={`url(#${belowClip})`}
          fill="none"
          className="stroke-berry"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Named at its right-hand end, outside the plot, where no point can sit on top of it. */}
        <text x={width - MARGIN.right + 9} y={baseline} className="fill-ink text-[0.75rem]">
          <tspan x={width - MARGIN.right + 9} dy="-0.25em">
            Average
          </tspan>
          <tspan x={width - MARGIN.right + 9} dy="1.15em" className="font-bold tabular-nums">
            {averageText}
          </tspan>
        </text>

        {active !== null ? (
          <line
            x1={x(active)}
            x2={x(active)}
            y1={MARGIN.top}
            y2={plotBottom}
            className="stroke-ink/45"
            strokeWidth={1}
          />
        ) : null}

        {/* Points: solid above the average, hollow below it, so the two never depend on colour. */}
        {points.map((point, index) => {
          const isActive = index === active;
          const radius = isActive ? 6 : 4;
          if (point.side === "below") {
            return (
              <circle
                key={point.label}
                cx={x(index)}
                cy={y(point.count)}
                r={radius}
                className="fill-paper stroke-berry"
                strokeWidth={2.5}
              />
            );
          }
          return (
            <circle
              key={point.label}
              cx={x(index)}
              cy={y(point.count)}
              r={radius + 1}
              className={cn("stroke-paper", point.side === "above" ? "fill-leaf" : "fill-ink-soft")}
              strokeWidth={2}
            />
          );
        })}
      </svg>

      {/* The readout for the week under the pointer or the slider. The same facts are in the table below the chart. */}
      {activePoint && active !== null ? (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-1 z-10 w-max max-w-[13rem] rounded-xl border-2 border-pine bg-paper px-3 py-2 text-[0.88rem] leading-snug shadow-sticker-sm transition-[left] duration-100 ease-out",
            // Sits on whichever side of the point has room.
            x(active) > width / 2 ? "-translate-x-[calc(100%+0.75rem)]" : "translate-x-3",
          )}
          style={{ left: x(active) }}
        >
          <p className="font-display text-[1.05rem] font-semibold">{plural(activePoint.count, noun)}</p>
          <p className="text-ink-soft">{activePoint.label}</p>
          <p className="mt-1 flex items-center gap-1.5 font-semibold">
            <SideKey side={activePoint.side} />
            {SIDE_WORDS[activePoint.side].replace(/^./, (letter) => letter.toUpperCase())}
          </p>
        </div>
      ) : null}

      {/*
        Keyboard and screen reader access: a real slider, hidden from sight, that
        steps through the weeks with the arrow keys and reads each one out.
      */}
      <input
        type="range"
        className="visually-hidden"
        min={0}
        max={count - 1}
        step={1}
        value={stepped}
        aria-label={`Step through the weeks of the chart. Use the arrow keys.`}
        aria-valuetext={points[stepped] ? valueText(points[stepped]) : undefined}
        onChange={(event) => {
          setStepped(Number(event.target.value));
          setHovered(null);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
    </div>
  );
}

/** A tiny copy of the mark for one side of the average: used in the tooltip and in the legend. */
export function SideKey({ side }: { side: ChartPoint["side"] | "average" }) {
  return (
    <svg aria-hidden="true" width="26" height="12" viewBox="0 0 26 12" className="shrink-0">
      {side === "average" ? (
        <line x1="1" x2="25" y1="6" y2="6" className="stroke-ink-soft" strokeWidth="1.5" strokeDasharray="6 4" />
      ) : (
        <>
          <line
            x1="1"
            x2="25"
            y1="6"
            y2="6"
            className={side === "above" ? "stroke-leaf" : side === "below" ? "stroke-berry" : "stroke-ink-soft"}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {side === "below" ? (
            <circle cx="13" cy="6" r="3.5" className="fill-paper stroke-berry" strokeWidth="2.5" />
          ) : (
            <circle
              cx="13"
              cy="6"
              r="4.5"
              className={cn("stroke-paper", side === "above" ? "fill-leaf" : "fill-ink-soft")}
              strokeWidth="1.5"
            />
          )}
        </>
      )}
    </svg>
  );
}
