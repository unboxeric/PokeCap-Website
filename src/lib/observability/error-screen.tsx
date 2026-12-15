"use client";

import { useEffect, useRef } from "react";
import { Button, capClass } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { features } from "@/lib/env";
import { errorDigest, reportError } from "./report";

interface ErrorScreenProps {
  /** Whatever was thrown. It is reported, never shown: error messages are not written for visitors. */
  error: unknown;
  /** Next.js's "load this part of the page again" function. */
  retry: () => void;
  /** Where the error was caught. Only used to label the report. */
  boundary: "route" | "root-layout";
}

/**
 * The "something went wrong" screen, shared by src/app/error.tsx (a page
 * failed) and src/app/global-error.tsx (the frame around every page failed).
 * It reports the error once, moves focus to the heading so screen-reader and
 * keyboard users know the page changed, and offers a way forward.
 */
export function ErrorScreen({ error, retry, boundary }: ErrorScreenProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const digest = errorDigest(error);

  useEffect(() => {
    reportError(error, { boundary, digest });
  }, [error, boundary, digest]);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="shell py-14 sm:py-20">
      <title>{`Something went wrong | ${siteConfig.name}`}</title>
      <div className="sticker mx-auto flex max-w-2xl flex-col items-center px-6 py-12 text-center sm:px-10">
        {/* A card that landed face down: decoration only. */}
        <div aria-hidden="true" className="relative mb-8 h-40 w-64">
          <div className="absolute top-4 left-1/2 aspect-[63/88] w-24 -translate-x-[115%] -rotate-12 rounded-[0.6rem] border-[2.5px] border-dashed border-pine/45 bg-white/60" />
          <div className="absolute top-0 left-1/2 flex aspect-[63/88] w-28 -translate-x-[35%] rotate-6 items-center justify-center rounded-[0.7rem] border-[length:var(--outline-width)] border-pine bg-foam shadow-sticker-sm">
            <span className="puff text-5xl">
              <span className="puff-letter [--puff-fill:var(--color-caramel)]">!</span>
            </span>
          </div>
        </div>

        {/* Focus is moved here by the code above, not by the Tab key, so the heading does not need a focus ring. */}
        <h1 ref={headingRef} tabIndex={-1} className="display-md outline-none">
          Something went wrong on our side
        </h1>
        <p className="mt-3 max-w-[46ch] text-ink-soft">
          This page hit a problem and could not finish loading. Trying again often fixes it.
          {features.sentry ? " A report of the error has been sent to us." : null}
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button tone="lagoon" size="lg" onClick={() => retry()}>
            Try again
          </Button>
          {/* A plain link on purpose: a full page load is the safest way out of a broken page. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className={capClass({ tone: "paper", size: "lg" })}>
            Go to the home page
          </a>
        </div>

        <p className="mt-8 max-w-[46ch] text-[0.95rem] text-ink-soft">
          If it keeps happening, email{" "}
          <a className="link text-ink" href={`mailto:${siteConfig.contact.email}`}>
            {siteConfig.contact.email}
          </a>{" "}
          and tell us which page you were on.
          {digest ? (
            <>
              {" "}
              Quoting this reference helps us find it: <span className="font-bold text-ink">{digest}</span>
            </>
          ) : null}
        </p>
      </div>
    </div>
  );
}
