"use client";

import { useSyncExternalStore } from "react";
import {
  getConsentSnapshot,
  getServerConsentSnapshot,
  subscribeToConsent,
  type ConsentSnapshot,
} from "@/lib/analytics/consent";

/**
 * The visitor's analytics choice and whether the banner is showing.
 *
 * The answer lives in the browser, so the server (and the first paint) always
 * see "nothing known, banner hidden". React then switches to the real value
 * without a hydration mismatch.
 */
export function useConsent(): ConsentSnapshot {
  return useSyncExternalStore(subscribeToConsent, getConsentSnapshot, getServerConsentSnapshot);
}
