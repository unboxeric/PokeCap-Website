"use client";

/**
 * @author: @dorianbaffier
 * @description: Hold Button
 * @version: 2.0.0
 * @date: 2026-10-16
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 *
 * Press and hold to confirm. The fill tracks the hold, drains back at a speed
 * that matches how far it got when released early, and on completion the
 * button turns solid and the label rolls to a drawn check.
 *
 * Adapted for PokeCap from components/kokonutui/hold-button.tsx
 * (Kokonut UI, MIT License, Copyright (c) 2025 kokonutUI). What changed:
 *   - class-variance-authority replaced by a plain tone map and cn();
 *     lucide-react icons replaced by Phosphor, with an `icon` prop;
 *   - colours mapped to PokeCap tokens (berry, leaf, pine), the pill shape
 *     and thick outline of the site, no dark-mode classes, 48px tall;
 *   - a way to confirm WITHOUT holding, for people who cannot keep a key or
 *     a pointer pressed and for assistive technology that sends a plain
 *     click: a two-step "confirm" that is always on offer under the button;
 *   - the start of a hold, letting go too soon and completion are announced
 *     to screen readers, and the instruction is tied to the button;
 *   - a `pending` state for work that carries on after the hold (a server
 *     action), and labels are plain strings so they can be announced;
 *   - the blur on the label swap is gone (movement only, and none at all
 *     for people who ask for reduced motion).
 */

import { ArchiveIcon, CircleNotchIcon, HandPalmIcon, TrashIcon, type Icon } from "@phosphor-icons/react";
import {
  AnimatePresence,
  type AnimationPlaybackControls,
  animate,
  MotionConfig,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { capClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type HoldButtonTone = "berry" | "leaf" | "pine";

const BASE_CLASS = [
  "group/hold relative inline-flex min-h-12 min-w-56 touch-none items-center justify-center overflow-hidden select-none",
  "rounded-full border-[length:var(--outline-width)] px-5 font-display text-[1.02rem] font-semibold text-ink",
  "cursor-pointer [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent]",
  "transition-[background-color,border-color,color] duration-150 ease-out",
  "disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-default",
].join(" ");

/** Idle look, the look once the hold is complete, and the colour of the fill that tracks the hold. */
const TONES: Record<HoldButtonTone, { button: string; fill: string; icon: string }> = {
  berry: {
    button: "border-berry bg-berry-soft hover:bg-berry-soft/60 data-complete:bg-berry data-complete:text-paper",
    fill: "bg-berry/25",
    icon: "text-berry",
  },
  leaf: {
    button: "border-leaf bg-leaf-soft hover:bg-leaf-soft/60 data-complete:bg-leaf data-complete:text-paper",
    fill: "bg-leaf/25",
    icon: "text-leaf",
  },
  pine: {
    button: "border-pine bg-paper hover:bg-foam data-complete:bg-pine data-complete:text-paper",
    fill: "bg-pine/20",
    icon: "text-pine",
  },
};

const TONE_DEFAULTS: Record<
  HoldButtonTone,
  { icon: Icon; label: string; completeLabel: string; confirmLabel: string }
> = {
  berry: { icon: TrashIcon, label: "Hold to delete", completeLabel: "Deleted", confirmLabel: "Yes, delete" },
  leaf: { icon: ArchiveIcon, label: "Hold to archive", completeLabel: "Archived", confirmLabel: "Yes, archive" },
  pine: { icon: HandPalmIcon, label: "Hold to confirm", completeLabel: "Confirmed", confirmLabel: "Yes, go ahead" },
};

export interface HoldButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Colour family. Each tone also picks a default icon and default wording. */
  tone?: HoldButtonTone;
  /** Idle label. Say "Hold to ..." so the button explains itself. */
  children?: ReactNode;
  /** Icon shown before the label. Defaults to the tone's icon. */
  icon?: Icon;
  /** How long (ms) the button has to be held. */
  holdDuration?: number;
  /** Label while holding. */
  holdingLabel?: string;
  /** Label once the hold completes. Also read out to screen readers. */
  completeLabel?: string;
  /** Label while `pending` is true. Also read out to screen readers. */
  pendingLabel?: string;
  /**
   * True while the work started by the hold is still going (a server action,
   * say). The button shows `pendingLabel` and waits; it resets once this goes
   * back to false.
   */
  pending?: boolean;
  /** How long (ms) the complete state shows before resetting. 0 keeps it. */
  resetAfter?: number;
  /**
   * Called once the button has been held for the full `holdDuration`, or the
   * two-step alternative was confirmed. A short click or an early release
   * never calls it.
   */
  onHoldComplete?: () => void;
  /** The question asked by the no-hold alternative, for example "Delete this message for good?". */
  confirmQuestion?: string;
  /** The button that says yes in the no-hold alternative. */
  confirmLabel?: string;
  /** The link under the button that opens the no-hold alternative. */
  alternativeLabel?: string;
  /** Classes for the element that wraps the button, its hint and the alternative. */
  wrapperClassName?: string;
}

type Phase = "idle" | "holding" | "complete";

const HOLD_KEYS = new Set([" ", "Enter"]);
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const LABEL_TRANSITION = { duration: 0.2, ease: EASE_OUT };
/** Time (ms) a full fill takes to drain after an early release. */
const DRAIN_MS = 300;
/** The holding label waits this long (ms), so a quick tap doesn't flicker it. */
const LABEL_DELAY_MS = 150;
/** A click this soon (ms) after a press or key is the tail of that press, not a separate click. */
const PRESS_CLICK_WINDOW_MS = 700;

function DrawnCheck() {
  return (
    <svg aria-hidden="true" className="size-5" fill="none" viewBox="0 0 16 16">
      <motion.path
        animate={{ pathLength: 1 }}
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
        initial={{ pathLength: 0 }}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        transition={{ duration: 0.3, delay: 0.1, ease: EASE_OUT }}
      />
    </svg>
  );
}

/** "1.5 seconds", "2 seconds", "1 second". */
function secondsText(ms: number): string {
  const seconds = Math.round(ms / 100) / 10;
  return `${seconds} ${seconds === 1 ? "second" : "seconds"}`;
}

export function HoldButton({
  className,
  wrapperClassName,
  tone = "berry",
  icon,
  holdDuration = 1200,
  holdingLabel = "Keep holding",
  completeLabel,
  pendingLabel = "Working on it",
  pending = false,
  resetAfter = 1800,
  onHoldComplete,
  confirmQuestion = "Are you sure?",
  confirmLabel,
  alternativeLabel = "Cannot hold? Confirm in two steps",
  children,
  type = "button",
  disabled,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  onKeyDown,
  onKeyUp,
  onBlur,
  onClick,
  onContextMenu,
  "aria-describedby": describedBy,
  ...props
}: HoldButtonProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [showHoldingLabel, setShowHoldingLabel] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const labelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phaseRef = useRef<Phase>("idle");
  const progress = useMotionValue(0);
  const animationRef = useRef<AnimationPlaybackControls | null>(null);
  const onHoldCompleteRef = useRef(onHoldComplete);
  const lastPressAtRef = useRef(0);
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  const holdButtonRef = useRef<HTMLButtonElement | null>(null);
  const alternativeRef = useRef<HTMLButtonElement | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const clipPath = useTransform(progress, (p) => `inset(0 ${(1 - p) * 100}% 0 0)`);
  const hintId = useId();
  const confirmId = useId();

  const toneClasses = TONES[tone];
  const defaults = TONE_DEFAULTS[tone];
  const IdleIcon = icon ?? defaults.icon;
  const doneLabel = completeLabel ?? defaults.completeLabel;
  const holdFor = secondsText(holdDuration);

  useEffect(() => {
    onHoldCompleteRef.current = onHoldComplete;
  }, [onHoldComplete]);

  useEffect(
    () => () => {
      animationRef.current?.stop();
      if (labelTimerRef.current) clearTimeout(labelTimerRef.current);
    },
    [],
  );

  const updatePhase = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
    if (labelTimerRef.current) {
      clearTimeout(labelTimerRef.current);
      labelTimerRef.current = null;
    }
    if (next === "holding") {
      labelTimerRef.current = setTimeout(() => setShowHoldingLabel(true), LABEL_DELAY_MS);
    } else {
      setShowHoldingLabel(false);
    }
  };

  // Back to idle once the complete state has been shown, but never while the work is still going.
  useEffect(() => {
    if (phase !== "complete" || pending || resetAfter <= 0) return;
    const timer = setTimeout(() => {
      progress.set(0);
      phaseRef.current = "idle";
      setPhase("idle");
      setAnnouncement("");
    }, resetAfter);
    return () => clearTimeout(timer);
  }, [phase, pending, resetAfter, progress]);

  const complete = () => {
    animationRef.current?.stop();
    progress.set(1);
    setConfirming(false);
    updatePhase("complete");
    setAnnouncement(`${doneLabel}.`);
    onHoldCompleteRef.current?.();
  };

  const startHold = () => {
    if (phaseRef.current !== "idle" || disabled) return;
    updatePhase("holding");
    setAnnouncement(`Holding. Keep holding for ${holdFor}.`);
    animationRef.current?.stop();
    // Picks up from wherever a previous drain left the fill.
    const remaining = (1 - progress.get()) * holdDuration;
    animationRef.current = animate(progress, 1, {
      duration: remaining / 1000,
      ease: "linear",
      onComplete: () => {
        if (phaseRef.current === "holding") complete();
      },
    });
  };

  const endHold = () => {
    if (phaseRef.current !== "holding") return;
    updatePhase("idle");
    setAnnouncement(
      `Let go too soon, so nothing happened. Hold for ${holdFor}, or use the button below: ${alternativeLabel}.`,
    );
    animationRef.current?.stop();
    // A near miss visibly unwinds; a short tap barely moves.
    animationRef.current = animate(progress, 0, {
      duration: shouldReduceMotion ? 0 : (progress.get() * DRAIN_MS) / 1000,
      ease: EASE_OUT,
    });
  };

  const openConfirm = () => {
    if (phaseRef.current === "complete" || disabled) return;
    setConfirming(true);
    setAnnouncement("");
  };

  // "Yes" removes the question, and the button that was pressed with it. Focus goes back to the hold
  // button (still focusable while done), so keyboard and screen reader users are not dropped to the top.
  const confirmYes = () => {
    holdButtonRef.current?.focus();
    complete();
  };

  const closeConfirm = () => {
    setConfirming(false);
    alternativeRef.current?.focus();
  };

  // The safe answer gets the focus when the question appears.
  useEffect(() => {
    if (confirming) cancelRef.current?.focus();
  }, [confirming]);

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(e);
    if (e.button !== 0) return;
    lastPressAtRef.current = e.timeStamp;
    // Touch pointers are captured implicitly, which would keep the hold
    // going after the finger slides off. Release so pointerleave cancels it.
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    startHold();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(e);
    if (HOLD_KEYS.has(e.key)) {
      // Stops Enter from firing click and Space from scrolling.
      e.preventDefault();
      lastPressAtRef.current = e.timeStamp;
      if (!e.repeat) startHold();
    }
  };

  const handleKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    onKeyUp?.(e);
    if (HOLD_KEYS.has(e.key)) {
      lastPressAtRef.current = e.timeStamp;
      endHold();
    }
  };

  /**
   * A click with no press before it comes from assistive technology (a
   * screen reader's "activate", voice control, a switch). Those cannot hold,
   * so they get the two-step question straight away.
   */
  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    onClick?.(e);
    const afterPress = lastPressAtRef.current > 0 && e.timeStamp - lastPressAtRef.current < PRESS_CLICK_WINDOW_MS;
    if (!afterPress) openConfirm();
  };

  const working = phase === "complete" && pending;

  let label: ReactNode = children ?? defaults.label;
  let labelKey: string = "idle";
  if (working) {
    label = pendingLabel;
    labelKey = "pending";
  } else if (phase === "complete") {
    label = doneLabel;
    labelKey = "complete";
  } else if (phase === "holding" && showHoldingLabel) {
    label = holdingLabel;
    labelKey = "holding";
  }

  let labelIcon = <IdleIcon aria-hidden="true" weight="bold" className={cn("size-5", toneClasses.icon)} />;
  if (labelKey === "pending") {
    labelIcon = <CircleNotchIcon aria-hidden="true" weight="bold" className="size-5 animate-spin" />;
  } else if (labelKey === "complete") {
    labelIcon = <DrawnCheck />;
  }

  return (
    <MotionConfig reducedMotion="user">
      <span className={cn("inline-flex max-w-full flex-col items-start gap-2", wrapperClassName)}>
        <button
          {...props}
          ref={holdButtonRef}
          aria-describedby={describedBy ? `${describedBy} ${hintId}` : hintId}
          aria-disabled={phase === "complete" || undefined}
          className={cn(BASE_CLASS, toneClasses.button, className)}
          data-complete={phase === "complete" || undefined}
          data-holding={phase === "holding" || undefined}
          disabled={disabled}
          onBlur={(e) => {
            onBlur?.(e);
            endHold();
          }}
          onClick={handleClick}
          onContextMenu={(e) => {
            onContextMenu?.(e);
            // A long press on a touch screen would otherwise open the browser's menu over the button.
            if (phaseRef.current === "holding") e.preventDefault();
          }}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onPointerCancel={(e) => {
            onPointerCancel?.(e);
            endHold();
          }}
          onPointerDown={handlePointerDown}
          onPointerLeave={(e) => {
            onPointerLeave?.(e);
            endHold();
          }}
          onPointerUp={(e) => {
            onPointerUp?.(e);
            lastPressAtRef.current = e.timeStamp;
            endHold();
          }}
          type={type}
        >
          {/* The fill is the tone at low strength, revealed left to right.
              It hides once the whole button turns solid. */}
          <motion.span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 transition-opacity duration-150 group-data-complete/hold:opacity-0",
              toneClasses.fill,
            )}
            style={{ clipPath }}
          />
          <span className="relative flex items-center justify-center overflow-hidden py-1">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 whitespace-nowrap"
                exit={{ opacity: 0, y: -10 }}
                initial={{ opacity: 0, y: 10 }}
                key={labelKey}
                transition={LABEL_TRANSITION}
              >
                {labelIcon}
                {label}
              </motion.span>
            </AnimatePresence>
          </span>
        </button>

        <span className="text-[0.92rem] leading-snug text-ink-soft">
          <span id={hintId}>Press and hold for {holdFor}.</span>{" "}
          <button
            ref={alternativeRef}
            type="button"
            className="link inline-flex min-h-11 items-center text-ink disabled:cursor-not-allowed disabled:opacity-60"
            aria-expanded={confirming}
            aria-controls={confirming ? confirmId : undefined}
            disabled={disabled || phase === "complete"}
            onClick={() => (confirming ? closeConfirm() : openConfirm())}
          >
            {alternativeLabel}
          </button>
        </span>

        {confirming ? (
          <span
            id={confirmId}
            role="group"
            aria-label={confirmQuestion}
            className="flex max-w-full flex-col gap-3 rounded-2xl border-2 border-pine/30 bg-paper p-4"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                closeConfirm();
              }
            }}
          >
            <span className="font-semibold text-ink">{confirmQuestion}</span>
            <span className="flex flex-wrap gap-2.5">
              <button
                type="button"
                className={capClass({ tone: tone === "berry" ? "berry" : "teal", size: "sm" })}
                onClick={confirmYes}
              >
                {confirmLabel ?? defaults.confirmLabel}
              </button>
              <button
                ref={cancelRef}
                type="button"
                className={capClass({ tone: "paper", size: "sm" })}
                onClick={closeConfirm}
              >
                Cancel
              </button>
            </span>
          </span>
        ) : null}

        {/* One polite live region: the start of a hold, letting go too soon, and the result. */}
        <span role="status" className="visually-hidden">
          {working ? `${pendingLabel}.` : announcement}
        </span>
      </span>
    </MotionConfig>
  );
}

export default HoldButton;
