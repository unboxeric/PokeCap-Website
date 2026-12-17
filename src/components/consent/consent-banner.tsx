"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChartBarIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { saveConsent, type ConsentChoice } from "@/lib/analytics/consent";
import styles from "./consent-banner.module.css";
import { useConsent } from "./use-consent";

/** The banner publishes its height here so the page can leave room for it (see ConsentBannerSpacer). */
const HEIGHT_VARIABLE = "--consent-banner-height";

const CONFIRMATION: Record<ConsentChoice, string> = {
  granted: "Analytics is on. You can change this at any time with Privacy choices at the bottom of the page.",
  denied: "Analytics is off. You can change this at any time with Privacy choices at the bottom of the page.",
};

/**
 * Asks whether analytics may run. Rendered by AnalyticsProvider, and only
 * when PostHog is configured.
 *
 * It is a banner, not a dialog: the page behind it stays usable, focus is not
 * trapped, and the two answers look the same so neither is nudged.
 *
 * It comes last in the page, after the footer, which matches where it sits on
 * screen and keeps "Skip to main content" the first stop for keyboard users.
 * Nobody has to reach it: until someone answers, analytics simply stays off.
 * Screen-reader users can jump to it as a named region, and "Privacy choices"
 * in the footer moves focus straight to it.
 */
export function ConsentBanner() {
  const { bannerOpen, choice, reopened } = useConsent();
  const panelRef = useRef<HTMLDivElement>(null);
  // True only while an answer hands focus on to "Privacy choices" (see choose()).
  const handingFocusOn = useRef(false);
  const [confirmation, setConfirmation] = useState("");

  // Opened from "Privacy choices": take the keyboard to the banner. On a first
  // visit it appears by itself and must not pull focus away from the page.
  useEffect(() => {
    if (bannerOpen && reopened) panelRef.current?.focus();
  }, [bannerOpen, reopened]);

  // While the banner is up, tell the page how tall it is. The spacer below the
  // footer uses it, and scroll-padding keeps a focused link from hiding
  // underneath the banner when someone tabs through the page.
  useEffect(() => {
    const panel = panelRef.current;
    if (!bannerOpen || !panel) return;
    const root = document.documentElement;
    const publish = () => {
      const height = `${Math.ceil(panel.getBoundingClientRect().height) + 24}px`;
      root.style.setProperty(HEIGHT_VARIABLE, height);
      root.style.scrollPaddingBottom = height;
    };
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(panel);

    // A browser only scrolls to a newly focused field when it is off screen.
    // One that is on screen but tucked behind the banner would stay there, so
    // nudge it into the clear space above (scrollIntoView respects the
    // scroll-padding set above).
    const keepFocusClear = (event: FocusEvent) => {
      // An answer is closing the banner, so it hides nothing: leave the scrolling to choose().
      if (handingFocusOn.current) return;
      const target = event.target;
      if (!(target instanceof HTMLElement) || panel.contains(target)) return;
      // Menus and other overlays sit above the banner and look after their own scrolling.
      if (target.closest('[role="dialog"]')) return;
      if (target.getBoundingClientRect().bottom > panel.getBoundingClientRect().top) {
        target.scrollIntoView({ block: "nearest" });
      }
    };
    document.addEventListener("focusin", keepFocusClear);

    return () => {
      observer.disconnect();
      document.removeEventListener("focusin", keepFocusClear);
      root.style.removeProperty(HEIGHT_VARIABLE);
      root.style.scrollPaddingBottom = "";
    };
  }, [bannerOpen]);

  /** `fromKeyboard`: the answer was given with Enter or Space rather than a mouse or a tap. */
  function choose(answer: ConsentChoice, fromKeyboard: boolean) {
    // "Privacy choices" in the footer, where the answer can be changed later.
    const privacyChoices = document.querySelector<HTMLElement>("[data-privacy-choices]");
    const focusWasInBanner = panelRef.current?.contains(document.activeElement) ?? false;
    saveConsent(answer);
    setConfirmation(CONFIRMATION[answer]);
    // The banner is about to disappear. Hand focus to "Privacy choices" so it is not lost to the top of the page.
    // Reopened: that is the button the visitor came from. First visit: only when focus was in the banner, and
    // a mouse or tap answer leaves the page where it is (someone using the keyboard needs to see where focus went).
    handingFocusOn.current = true;
    if (reopened) privacyChoices?.focus();
    else if (focusWasInBanner) privacyChoices?.focus({ preventScroll: !fromKeyboard });
    handingFocusOn.current = false;
  }

  return (
    <>
      {/* Read out by screen readers after an answer; never visible. */}
      <p role="status" className="visually-hidden">
        {confirmation}
      </p>

      {bannerOpen ? (
        <section
          aria-labelledby="consent-banner-title"
          // "ph-no-capture": PostHog never records clicks inside the banner, including the answer itself.
          className="ph-no-capture pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-5 sm:pb-5"
        >
          <div
            ref={panelRef}
            tabIndex={-1}
            className={`${styles.panel} sticker pointer-events-auto mx-auto flex max-w-3xl flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5`}
          >
            <div className="flex min-w-0 flex-1 gap-3">
              {/* The icon steps aside on the narrowest phones so the words get the full width. */}
              <ChartBarIcon
                aria-hidden="true"
                weight="duotone"
                className="mt-0.5 hidden size-8 shrink-0 text-teal-deep min-[360px]:block"
              />
              <div className="min-w-0">
                <p id="consent-banner-title" className="font-display text-lg leading-tight font-semibold text-ink">
                  Allow extra analytics?
                </p>
                {/* Vercel's cookie-free count runs whatever the answer (see the privacy policy); only PostHog asks. */}
                <p className="mt-1 text-[0.95rem] leading-snug text-ink-soft">
                  A simple page-view count without cookies runs either way. If you say yes, PostHog also records which
                  pages you read and which links and buttons you click, with a random ID kept in this browser. It never
                  sees what you type into a form.{" "}
                  <Link href="/privacy" className="link text-ink">
                    Privacy policy
                  </Link>
                </p>
                {reopened && choice ? (
                  <p className="mt-2 text-[0.95rem] font-bold text-ink">
                    {choice === "granted" ? "Analytics is on at the moment." : "Analytics is off at the moment."}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Same size, same colour: neither answer is pushed. A click made with Enter or Space has a
                `detail` of 0; a mouse click or a tap counts its clicks, so it is 1 or more. */}
            <div className="grid shrink-0 grid-cols-2 gap-3">
              <Button tone="paper" onClick={(event) => choose("denied", event.detail === 0)}>
                No thanks
              </Button>
              <Button tone="paper" onClick={(event) => choose("granted", event.detail === 0)}>
                Accept
              </Button>
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}

/**
 * Empty space under the footer, as tall as the banner, so the last lines of
 * the page can still be scrolled into view while the banner is showing. It is
 * the footer's colour, so it reads as part of the footer. Zero height otherwise.
 */
export function ConsentBannerSpacer() {
  return <div aria-hidden="true" className="h-[var(--consent-banner-height,0px)] shrink-0 bg-ink" />;
}
