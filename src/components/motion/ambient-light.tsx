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
 *    in CSS; this watches them with one IntersectionObserver and marks each
 *    with data-gloss="in" the first time it is properly in view, which plays
 *    a single light sweep across it. Each heading is unobserved once it has
 *    shone, so it happens once per heading per page. Nothing is marked under
 *    reduced motion, and without JavaScript the headings simply keep their
 *    still gloss.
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

function HeadingShine() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-gloss", "in");
          observer.unobserve(entry.target);
        }
      },
      // Wait until the heading is well inside the window, not just touching the bottom edge.
      { rootMargin: "0px 0px -12% 0px", threshold: 0.5 },
    );

    // The new page has rendered by the time this effect runs after a navigation.
    for (const heading of document.querySelectorAll(GLOSSY_HEADINGS)) {
      if (!heading.hasAttribute("data-gloss")) observer.observe(heading);
    }
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
