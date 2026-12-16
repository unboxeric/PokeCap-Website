"use client";

/*
 * What the visitor's device has asked for: less motion, less data.
 *
 * Every moving piece in this folder checks here before it starts, so the rules
 * live in one place:
 *
 * - Reduced motion: no autoplaying video, no canvas animation, no scroll-linked
 *   movement.
 * - Data saver (or a slow connection): no video download and no canvas loop.
 *
 * The hooks answer "no" on the server and while the page is waking up, and
 * only switch to "yes" once the browser has been asked. That way the page that
 * arrives from the server is always the calm one and nothing has to be undone.
 */
import { useSyncExternalStore } from "react";

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** The part of the Network Information API this site reads. Chromium only; undefined elsewhere. */
export interface ConnectionInfo {
  saveData?: boolean;
  effectiveType?: string;
  addEventListener?: (type: "change", listener: () => void) => void;
  removeEventListener?: (type: "change", listener: () => void) => void;
}

/** The browser's connection hints, or undefined when it does not share any. */
export function readConnection(): ConnectionInfo | undefined {
  if (typeof navigator === "undefined") return undefined;
  return (navigator as Navigator & { connection?: ConnectionInfo }).connection;
}

/** True when the visitor switched on data saver, or the browser reports a 2G-class connection. */
export function isConstrainedConnection(connection: ConnectionInfo | undefined): boolean {
  if (!connection) return false;
  if (connection.saveData === true) return true;
  return connection.effectiveType === "slow-2g" || connection.effectiveType === "2g";
}

/** For code that runs outside React (the canvas loop). */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/** A finger rather than a mouse: phones and most tablets. */
export const COARSE_POINTER_QUERY = "(pointer: coarse)";

/**
 * True on devices where a looping full-screen effect costs more smoothness than
 * it gives back: a touch screen (usually a phone, where scrolling is the main
 * thing people do) or a processor with four cores or fewer. Such devices get
 * the calm, still version of decorative effects. Reading navigator is cheap,
 * but this is still meant to be called once, not every frame.
 */
export function isLowPowerDevice(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia(COARSE_POINTER_QUERY).matches) return true;
  const cores = navigator.hardwareConcurrency;
  // Some privacy-minded browsers hide the core count; unknown is not "low".
  return typeof cores === "number" && cores > 0 && cores <= 4;
}

// One subscribe function per query, so React does not re-subscribe on every render.
const mediaSubscribers = new Map<string, (onChange: () => void) => () => void>();

function subscribeToMedia(query: string) {
  let subscribe = mediaSubscribers.get(query);
  if (!subscribe) {
    subscribe = (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    };
    mediaSubscribers.set(query, subscribe);
  }
  return subscribe;
}

/**
 * Follows a CSS media query. `serverValue` is what the server (and the first
 * moment in the browser) reports, so the two always agree.
 */
export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    subscribeToMedia(query),
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

function subscribeToConnection(onChange: () => void) {
  const connection = readConnection();
  connection?.addEventListener?.("change", onChange);
  return () => connection?.removeEventListener?.("change", onChange);
}

/** True once the browser is running and the visitor has not asked for reduced motion. */
export function useMotionAllowed(): boolean {
  return !useMediaQuery(REDUCED_MOTION_QUERY, true);
}

/** True once the browser is running and nothing asks us to save data. False on the server. */
export function useDataAllowed(): boolean {
  return useSyncExternalStore(
    subscribeToConnection,
    () => !isConstrainedConnection(readConnection()),
    () => false,
  );
}

/** Moving, data-hungry media (video, the canvas loop) may run: motion is fine and data is not being saved. */
export function useRichMediaAllowed(): boolean {
  const motion = useMotionAllowed();
  const data = useDataAllowed();
  return motion && data;
}

function subscribeToVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

/** False while the tab is in the background, so work can stop until the visitor comes back. */
export function useTabVisible(): boolean {
  return useSyncExternalStore(
    subscribeToVisibility,
    () => !document.hidden,
    () => true,
  );
}
