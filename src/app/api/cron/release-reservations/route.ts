import { revalidateTag } from "next/cache";
import { connection } from "next/server";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import { reportCheckoutProblem } from "@/lib/checkout/report";
import { serverEnv } from "@/lib/env.server";
import { safeEqual } from "@/lib/security/request";
import { getAdminSupabase } from "@/lib/supabase/admin";

/**
 * Daily safety net (see vercel.json): gives back stock held by checkouts that
 * ran out of time when Stripe's "expired" message never reached us.
 *
 * Vercel Cron calls this with "Authorization: Bearer <CRON_SECRET>". Without
 * that exact header the request is refused, and when no secret is set the
 * route refuses everyone rather than being open to the internet.
 */

const json = (body: Record<string, unknown>, status: number) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request): Promise<Response> {
  // Always answer at request time. Without this, a build made before CRON_SECRET
  // was set could bake the "not configured" reply into a static response.
  await connection();

  const secret = serverEnv.cronSecret;
  if (!secret) return json({ error: "Scheduled jobs are not configured." }, 503);

  const header = request.headers.get("authorization") ?? "";
  if (!safeEqual(header, `Bearer ${secret}`)) return json({ error: "Not authorised." }, 401);

  const admin = getAdminSupabase();
  if (!admin) return json({ error: "The database is not configured." }, 503);

  const { data, error } = await admin.rpc("release_expired_orders");
  if (error) {
    reportCheckoutProblem("release_expired_orders", error.message, { code: error.code });
    return json({ error: "Could not release expired reservations." }, 500);
  }

  const released = typeof data === "number" ? data : 0;
  if (released > 0) revalidateTag(CATALOG_TAG, "max");
  return json({ released }, 200);
}
