import { connection } from "next/server";
import { serverFeatures } from "@/lib/env.server";

/**
 * GET /api/health
 *
 * A quick "is the site up, and which services are connected?" check for the
 * owner and for uptime monitors. It only ever answers true or false for each
 * service: never a key, an address or any other value.
 */
export async function GET() {
  // Answer from the running server each time, never from a copy made at build time.
  await connection();

  return Response.json(
    {
      status: "ok",
      integrations: {
        database: serverFeatures.supabaseAdmin,
        signIn: serverFeatures.clerk,
        rateLimiting: serverFeatures.upstash,
        analytics: serverFeatures.posthog,
        errorMonitoring: serverFeatures.sentry,
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
