"use client";

/*
 * HeaderScrollWatch: tells the sticky header when the page has scrolled, so
 * CSS can tuck the bar in a little and give it a deeper shadow.
 *
 * Props:
 *   targetId   the id of the element that gets `data-scrolled="true"` once the
 *              top of the page is out of view (the <header>).
 *
 * How: a 1px-wide, 32px-tall invisible marker sits at the very top of the
 * page, and an IntersectionObserver watches it. No scroll listener, no work
 * per frame, and nothing changes size, so the layout never shifts. The look
 * itself lives in globals.css (`.site-header`), using transform only.
 */
import { useEffect, useRef } from "react";

export function HeaderScrollWatch({ targetId }: { targetId: string }) {
  const markerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const marker = markerRef.current;
    const target = document.getElementById(targetId);
    if (!marker || !target || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      target.dataset.scrolled = entry && !entry.isIntersecting ? "true" : "false";
    });
    observer.observe(marker);
    return () => observer.disconnect();
  }, [targetId]);

  return <div ref={markerRef} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 h-8 w-px" />;
}
