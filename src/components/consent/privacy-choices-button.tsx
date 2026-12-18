"use client";

import type { ComponentProps } from "react";
import { openConsentBanner } from "@/lib/analytics/consent";
import { features } from "@/lib/env";
import { cn } from "@/lib/utils";

type PrivacyChoicesButtonProps = Omit<ComponentProps<"button">, "type" | "onClick" | "children"> & {
  /** The words on the button. */
  label?: string;
};

/**
 * Reopens the analytics banner so a visitor can change their answer later.
 * SiteFooter shows it in its bottom row, next to "Photo credits": the banner
 * and the privacy policy send visitors to "the bottom of the page" for it.
 *
 * It renders nothing while PostHog is not configured: with no analytics there
 * is no choice to make. It looks like a text link and takes the colour of the
 * text around it; pass `className` to match its neighbours.
 */
export function PrivacyChoicesButton({ label = "Privacy choices", className, ...props }: PrivacyChoicesButtonProps) {
  if (!features.posthog) return null;

  return (
    <button
      type="button"
      // The banner looks for this attribute to hand focus back after an answer.
      data-privacy-choices=""
      onClick={openConsentBanner}
      className={cn(
        // "ph-no-capture": opening the privacy banner is never recorded by analytics.
        "ph-no-capture inline-flex min-h-11 cursor-pointer items-center text-left underline-offset-4 hover:underline",
        // The global focus ring is dark; on the dark footer it has to follow the text colour instead.
        "focus-visible:outline-current",
        className,
      )}
      {...props}
    >
      {label}
    </button>
  );
}
