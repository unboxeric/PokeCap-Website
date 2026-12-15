import "server-only";
import Stripe from "stripe";
import { serverEnv } from "@/lib/env.server";

let client: Stripe | null = null;

/**
 * The Stripe SDK, or null when no secret key is set (demo mode). Created on
 * first use rather than at import time, because `new Stripe("")` throws and
 * the site must build with an empty environment.
 */
export function getStripe(): Stripe | null {
  if (!serverEnv.stripeSecretKey) return null;
  client ??= new Stripe(serverEnv.stripeSecretKey, {
    // The version this SDK release was written for. Create the webhook endpoint
    // in the Stripe Dashboard with the same version so event payloads match.
    apiVersion: "2026-11-18.endive",
    maxNetworkRetries: 2,
    timeout: 20_000,
  });
  return client;
}

/**
 * Stripe Tax is off unless STRIPE_AUTOMATIC_TAX=true. Turning it on before
 * Stripe Tax is set up in the Dashboard makes every checkout fail, so it is
 * an explicit switch rather than a default.
 */
export const stripeAutomaticTax = process.env.STRIPE_AUTOMATIC_TAX?.trim().toLowerCase() === "true";
