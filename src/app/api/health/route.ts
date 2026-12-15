import { connection } from "next/server";

/**
 * GET /api/health
 *
 * A quick "is the site up?" check for uptime monitors. It says nothing about
 * which services are connected: the owner sees that at /admin/setup, behind
 * sign-in, so strangers cannot learn which protections are switched on.
 */
export async function GET() {
  // Answer from the running server each time, never from a copy made at build time.
  await connection();
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
