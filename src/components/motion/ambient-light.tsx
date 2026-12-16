"use client";

/*
 * AmbientLight: the warm morning sun over every page.
 *
 * Two small jobs, both mounted ONCE in src/app/layout.tsx:
 *
 * 1. The light rays. One fixed, empty <div> styled by .sunlight in
 *    globals.css: faint rays fanning out from the top right corner, swaying
 *    a few degrees over half a minute, over the warm glow of the sun itself.
 *    Pure CSS, moved by transform only, so it never costs the scroll
 *    anything. Decorative: aria-hidden, no pointer events, and still under
 *    reduced motion. (The cooler, dimmer rest of the morning is the body
 *    backdrop, body::before, under the lagoon canvas.)
 *
 * 2. The heading shine. Display headings and puffy titles have a glass gloss
 *    in CSS; this watches them with one IntersectionObserver and, the first
 *    time each is properly in view, plays a single light sweep across it
 *    with the Web Animations API (the band's background-position, from off
 *    the left edge to its resting place off the right). It never writes to
 *    the DOM: a heading further down may not have hydrated yet, and an added
 *    attribute would make React report a mismatch. Each heading shines once
 *    per page; nothing plays under reduced motion, and without JavaScript the
 *    headings simply keep their still gloss.
 */
import { Suspense, useEffect } from "react";
import { usePathname } from "next/navigation";

const GLOSSY_HEADINGS = ".puff, .display-xl, .display-lg, .display-md, .display-sm";

export function AmbientLight() {
  return (
    <>
      <div aria-hidden="true" className="sunlight">
        <div className="sunlight-rays" />
      </div>
      {/* Reads the URL (to look again after each navigation), so it waits in Suspense. */}
      <Suspense fallback={null}>
        <HeadingShine />
      </Suspense>
    </>
  );
}

/** Both gloss layers listed, so the still gloss layer (the second) never moves. */
const SWEEP: Keyframe[] = [{ backgroundPosition: "100% 0, 0 0" }, { backgroundPosition: "0% 0, 0 0" }];
const EASE_SETTLE = "cubic-bezier(0.22, 1, 0.36, 1)";

function shine(heading: Element) {
  if (heading.classList.contains("puff")) {
    // Puffy titles: each letter's glass copy (::after) shines in turn, left to right.
    heading.querySelectorAll(".puff-letter[data-letter]").forEach((letter, index) => {
      letter.animate(SWEEP, {
        duration: 900,
        delay: 150 + index * 40,
        easing: EASE_SETTLE,
        pseudoElement: "::after",
      });
    });
  } else {
    heading.animate(SWEEP, { duration: 1100, delay: 100, easing: EASE_SETTLE });
  }
}

function HeadingShine() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined" || typeof Element.prototype.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          shine(entry.target);
        }
      },
      // Wait until the heading is well inside the window, not just touching the bottom edge.
      { rootMargin: "0px 0px -12% 0px", threshold: 0.5 },
    );

    // The new page has rendered by the time this effect runs after a navigation.
    document.querySelectorAll(GLOSSY_HEADINGS).forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
