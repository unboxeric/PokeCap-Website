"use client";

import type { ReactNode } from "react";
import { ButtonLink, type ButtonSize, type ButtonTone } from "@/components/ui/button";

interface JumpLinkProps {
  /** The id of the part of the page to scroll to. */
  targetId: string;
  /**
   * The id of the element that should take keyboard focus (give it
   * tabIndex={-1}). Usually the heading of the target.
   */
  focusId: string;
  tone?: ButtonTone;
  size?: ButtonSize;
  children: ReactNode;
}

/**
 * A button-styled link to a form further down the same page.
 *
 * Scrolling alone leaves keyboard and screen reader users behind: their place
 * stays on the link, now out of sight, and the next Tab press goes somewhere
 * else entirely. So as well as scrolling, this moves focus to the heading of
 * the form. Without JavaScript it is an ordinary #link, which browsers handle
 * correctly by themselves.
 */
export function JumpLink({ targetId, focusId, tone, size, children }: JumpLinkProps) {
  return (
    <ButtonLink
      href={`#${targetId}`}
      tone={tone}
      size={size}
      // preventScroll: the link itself (and the smooth scrolling) decides where the page ends up.
      onClick={() => document.getElementById(focusId)?.focus({ preventScroll: true })}
    >
      {children}
    </ButtonLink>
  );
}
