"use client";

/*
 * LazyScrollProgress: the reading bar under the header (ScrollProgress),
 * fetched just after the page instead of with it.
 *
 * The bar is invisible until the visitor scrolls, so nothing is lost by
 * loading it a moment later. On the text pages (privacy, terms, credits, most
 * guides) it is the only thing that needs Motion, about 120 KB of script
 * before compression, which those pages now load after they are up instead of
 * before. `ssr: false` keeps it out of the server render, so its code is only
 * fetched in the browser once the page is running. Mount this one, in
 * src/app/layout.tsx.
 */
import dynamic from "next/dynamic";

export const LazyScrollProgress = dynamic(() => import("./scroll-progress").then((mod) => mod.ScrollProgress), {
  ssr: false,
});
