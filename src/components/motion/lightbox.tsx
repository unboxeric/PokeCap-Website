"use client";

/*
 * Lightbox: shows one picture large, over the page, with its caption, and
 * steps through a list of them. PhotoGallery and CardShowcase both open this;
 * use those rather than this directly unless you are building a third kind of
 * gallery.
 *
 * Props:
 *   items          the pictures, in order. Each is a LightboxItem:
 *                    id, src, width, height   the file and its real pixel size
 *                    alt                      what the picture shows
 *                    title                    the caption's first line
 *                    detail?                  more caption (text or elements)
 *                    credit?                  a MediaCredit from the media list
 *                    blurDataURL?             blurred preview while it loads
 *                    frame?                   "photo" (default) or "card": a
 *                                             card gets the holographic foil
 *                                             and tilt, and round corners
 *   index          which picture is open, or null for closed.
 *   onIndexChange  called with the new index, or null to close.
 *   noun?          what one item is called in button labels: "photo"
 *                  (default) or for example "card".
 *   returnFocusTo? a ref to the element that opened it. Focus goes back there
 *                  on close. (Radix does this by itself in most browsers;
 *                  Safari does not focus a button when it is clicked, so the
 *                  ref makes it certain.)
 *
 * Built on the Radix Dialog from the installed `radix-ui` package, which
 * gives the focus trap, Escape to close and the dialog semantics. Added here:
 * left / right arrow keys (and Home / End), swipe on touch screens, a counter,
 * and the caption announced politely when the picture changes.
 *
 * The picture is never drawn larger than its real pixel width, so a small scan
 * is not blown up into a blur. Page scrolling is paused while it is open.
 */
import Image from "next/image";
import { Dialog } from "radix-ui";
import { CaretLeftIcon, CaretRightIcon, XIcon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import type { MediaCredit } from "@/data/media";
import { HoloCard } from "@/components/cards/holo-card";
import { useScrollLock } from "@/components/providers/smooth-scroll";
import { capClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { creditLine, safeSourceUrl } from "./media-source";

export interface LightboxItem {
  id: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  title: string;
  detail?: ReactNode;
  credit?: MediaCredit;
  blurDataURL?: string;
  frame?: "photo" | "card";
}

export interface LightboxProps {
  items: readonly LightboxItem[];
  index: number | null;
  onIndexChange: (index: number | null) => void;
  noun?: string;
  returnFocusTo?: RefObject<HTMLElement | null>;
}

/** A sideways swipe has to travel this far, in pixels, to count. */
const SWIPE_DISTANCE = 56;

/** The index `step` places along, wrapping round at either end. */
export function wrapIndex(index: number, step: number, count: number): number {
  if (count <= 0) return 0;
  return (((index + step) % count) + count) % count;
}

export function Lightbox({ items, index, onIndexChange, noun = "photo", returnFocusTo }: LightboxProps) {
  const open = index !== null && index >= 0 && index < items.length;
  const item = open ? items[index] : undefined;
  const many = items.length > 1;
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  useScrollLock(open);

  function step(by: number) {
    if (index === null || !many) return;
    onIndexChange(wrapIndex(index, by, items.length));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!many) return;
    if (event.key === "ArrowRight") step(1);
    else if (event.key === "ArrowLeft") step(-1);
    else if (event.key === "Home") onIndexChange(0);
    else if (event.key === "End") onIndexChange(items.length - 1);
    else return;
    event.preventDefault();
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    swipeStart.current = event.pointerType === "touch" ? { x: event.clientX, y: event.clientY } : null;
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) >= SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  }

  const sourceUrl = item?.credit ? safeSourceUrl(item.credit.sourceUrl) : null;
  const iconButton = capClass({ tone: "paper", size: "sm", iconOnly: true });

  return (
    <Dialog.Root open={open} onOpenChange={(next) => (next ? undefined : onIndexChange(null))}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/90" />
        <Dialog.Content
          data-lenis-prevent
          onKeyDown={handleKeyDown}
          onCloseAutoFocus={(event) => {
            const opener = returnFocusTo?.current;
            if (opener && opener.isConnected) {
              event.preventDefault();
              opener.focus();
            }
          }}
          className="fixed inset-0 z-50 flex flex-col gap-3 p-3 outline-none sm:gap-4 sm:p-5"
        >
          {item ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <p className="tabular pl-1 font-display text-lg font-semibold text-paper">
                  {many ? `${(index ?? 0) + 1} of ${items.length}` : null}
                </p>
                <div className="flex items-center gap-2">
                  {many ? (
                    <>
                      <button
                        type="button"
                        aria-label={`Previous ${noun}`}
                        onClick={() => step(-1)}
                        className={iconButton}
                      >
                        <CaretLeftIcon size={22} weight="bold" aria-hidden="true" />
                      </button>
                      <button type="button" aria-label={`Next ${noun}`} onClick={() => step(1)} className={iconButton}>
                        <CaretRightIcon size={22} weight="bold" aria-hidden="true" />
                      </button>
                    </>
                  ) : null}
                  <Dialog.Close asChild>
                    <button type="button" aria-label="Close" className={iconButton}>
                      <XIcon size={22} weight="bold" aria-hidden="true" />
                    </button>
                  </Dialog.Close>
                </div>
              </div>

              {/*
                The picture area. It is a size container, so the picture can be
                told "as wide as fits both ways" in CSS (cqw / cqh) without
                measuring anything in JavaScript.
              */}
              <div
                className="[container-type:size] flex min-h-0 flex-1 touch-pan-y items-center justify-center"
                onPointerDown={handlePointerDown}
                onPointerUp={handlePointerUp}
                onPointerCancel={() => {
                  swipeStart.current = null;
                }}
                // A click on the dark space beside the picture closes, as people expect.
                onClick={(event) => {
                  if (event.target === event.currentTarget) onIndexChange(null);
                }}
              >
                <motion.div
                  // A new key per picture replays the small entrance when stepping.
                  key={item.id}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", duration: 0.45, bounce: 0.18 }}
                  style={{
                    aspectRatio: `${item.width} / ${item.height}`,
                    width: `min(100cqw, calc(100cqh * ${item.width} / ${item.height}), ${item.width}px)`,
                  }}
                >
                  <LightboxPicture item={item} />
                </motion.div>
              </div>

              <div
                data-lenis-prevent
                aria-live="polite"
                className="sticker sticker-flat mx-auto max-h-[34svh] w-full max-w-2xl shrink-0 overflow-y-auto px-5 py-4 text-ink"
              >
                <Dialog.Title className="display-sm">{item.title}</Dialog.Title>
                {item.detail ? (
                  <Dialog.Description asChild>
                    <div className="mt-1">{item.detail}</div>
                  </Dialog.Description>
                ) : (
                  <Dialog.Description className="visually-hidden">{item.alt}</Dialog.Description>
                )}
                {item.credit ? (
                  <p className="mt-2 text-sm text-ink-soft">
                    {creditLine(item.credit)}
                    {sourceUrl ? (
                      <>
                        {". "}
                        <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="link">
                          Source<span className="visually-hidden"> (opens in a new tab)</span>
                        </a>
                      </>
                    ) : null}
                  </p>
                ) : null}
              </div>
            </>
          ) : (
            // Radix asks for a title even in the instant before the content is known.
            <Dialog.Title className="visually-hidden">Picture viewer</Dialog.Title>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function LightboxPicture({ item }: { item: LightboxItem }) {
  const hasBlur = item.blurDataURL?.startsWith("data:image/") ?? false;
  const picture = (
    <Image
      src={item.src}
      // The caption already says it when the two are the same; do not read it twice.
      alt={item.alt === item.title ? "" : item.alt}
      fill
      sizes={`min(100vw, ${item.width}px)`}
      placeholder={hasBlur ? "blur" : "empty"}
      blurDataURL={hasBlur ? item.blurDataURL : undefined}
      className={cn("object-contain", item.frame === "card" ? "rounded-[var(--radius-card)]" : "rounded-2xl")}
    />
  );
  if (item.frame === "card") {
    return (
      <HoloCard tilt={0.6} className="h-full w-full">
        {picture}
      </HoloCard>
    );
  }
  return <div className="relative h-full w-full">{picture}</div>;
}
