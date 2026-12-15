import "server-only";
import { headers } from "next/headers";
import { publicEnv } from "@/lib/env";

/**
 * Best available client address for rate limiting.
 * On Vercel, x-real-ip and the first x-forwarded-for entry are set by the
 * platform and cannot be spoofed by the visitor.
 *
 * This assumes visitors reach Vercel directly: pokecap.ca's DNS records at
 * Cloudflare must stay "DNS only" (grey cloud). Behind Cloudflare's proxy every
 * visitor would share the proxy's address and one rate limit. Do not switch to
 * cf-connecting-ip without first proving a request really came through Cloudflare.
 */
export function ipFromHeaders(source: Headers): string {
  const real = source.get("x-real-ip")?.trim();
  if (real) return real;
  const forwarded = source.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}

export async function getClientIp(): Promise<string> {
  return ipFromHeaders(await headers());
}

/**
 * Cross-site request check for route handlers that change state. (Server
 * Actions get the same check from Next.js itself.) Requests without an Origin
 * header, such as webhooks or curl, are judged by their own authentication.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    const originHost = new URL(origin).host;
    return originHost === host || originHost === new URL(publicEnv.siteUrl).host;
  } catch {
    return false;
  }
}

/** Compare two secrets without leaking how many leading characters match. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
