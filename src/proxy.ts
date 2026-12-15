import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { rateLimit } from "@/lib/security/rate-limit";
import { ipFromHeaders } from "@/lib/security/request";

/**
 * Runs before every matched request (Next.js 16 calls this file "proxy";
 * it used to be "middleware").
 *
 *   1. Rate limits the JSON API by client address.
 *   2. Runs Clerk so pages and actions can read the signed-in user.
 *
 * It deliberately does NOT decide who may see which page. Each protected
 * page, route handler and server action checks that itself (see
 * src/lib/auth/session.ts), so a routing quirk can never expose one.
 */

const hasClerk = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() && process.env.CLERK_SECRET_KEY?.trim());

async function guard(request: NextRequest): Promise<NextResponse | null> {
  const { pathname } = request.nextUrl;

  // Webhooks are authenticated by their signature and arrive in bursts from
  // the provider's servers; cron is authenticated by its secret.
  if (pathname.startsWith("/api/") && !pathname.startsWith("/api/webhooks/") && !pathname.startsWith("/api/cron/")) {
    const result = await rateLimit("api", ipFromHeaders(request.headers));
    if (!result.success) {
      return NextResponse.json(
        { error: "Too many requests. Please slow down." },
        { status: 429, headers: { "Retry-After": String(result.retryAfter), "Cache-Control": "no-store" } },
      );
    }
  }
  return null;
}

const withClerk = clerkMiddleware(async (_auth, request) => {
  return (await guard(request)) ?? NextResponse.next();
});

export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  if (hasClerk) return withClerk(request, event);
  return (await guard(request)) ?? NextResponse.next();
}

export const config = {
  matcher: [
    // Everything except Next.js internals, static files, the analytics proxy and the error-report tunnel.
    "/((?!_next|ingest|monitoring|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    // Clerk's own frontend API proxy.
    "/__clerk/(.*)",
  ],
};
