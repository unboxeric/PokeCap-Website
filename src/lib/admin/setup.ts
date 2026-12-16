import "server-only";
import { serverEnv, serverFeatures } from "@/lib/env.server";
import { ownerNoticesEnabled } from "@/lib/notify/send";

/**
 * Which services this deployment has the keys for, for the Setup page.
 *
 * Only yes/no answers leave this file. No key, address or user id is ever
 * returned, so nothing secret can reach the page by accident.
 */
export interface SetupItem {
  key: string;
  name: string;
  /** What the service does for the site, in a sentence. */
  purpose: string;
  ready: boolean;
  /** What is in place, or what is still to do. */
  status: string;
  /** The names (never the values) of the settings involved. */
  settings: readonly string[];
}

export function setupItems(): SetupItem[] {
  // Only whether anything is listed: the addresses and ids themselves never leave this file.
  const hasAdminList = serverEnv.adminEmails.length > 0 || serverEnv.adminUserIds.length > 0;
  const notices = ownerNoticesEnabled();

  return [
    {
      key: "database",
      name: "Database (Supabase)",
      purpose: "Keeps the sell requests, the contact messages and the vending schedule.",
      ready: serverFeatures.supabaseAdmin,
      status: serverFeatures.supabaseAdmin
        ? "Connected. The forms save what people send, and this admin area reads and changes it."
        : serverFeatures.supabase
          ? "The project address is set but the secret key is missing. Until it is added, the forms tell visitors they are not connected and this area has nothing to show."
          : "Not connected yet. Create a Supabase project, run the files in supabase/migrations, then add the two settings below. Until then the forms tell visitors they are not connected.",
      settings: ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SECRET_KEY"],
    },
    {
      key: "sign-in",
      name: "Sign-in (Clerk)",
      purpose: "Lets you, and only you and the staff you invite, open this admin area.",
      ready: serverFeatures.clerk,
      status: serverFeatures.clerk
        ? "Switched on. Invite staff from the Clerk dashboard; there is no sign-up page on the site."
        : "Not switched on. Without it nobody can sign in and the admin area answers “page not found”. Add both Clerk keys.",
      settings: ["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY"],
    },
    {
      key: "admins",
      name: "Who counts as an admin",
      purpose: "Signing in is not enough: an account must also be marked as an admin.",
      ready: hasAdminList,
      status: hasAdminList
        ? "At least one email address or user ID is listed. Accounts given the role “admin” in Clerk get in as well."
        : "Nobody is listed. Only accounts given the role “admin” in Clerk can get in. The simplest way to make sure you can is to list the email address you sign in with; it must be verified in Clerk.",
      settings: ["ADMIN_EMAILS", "ADMIN_USER_IDS"],
    },
    {
      key: "rate-limit",
      name: "Rate limiting (Upstash Redis)",
      purpose: "Stops one visitor or script from sending the forms over and over.",
      ready: serverFeatures.upstash,
      status: serverFeatures.upstash
        ? "Connected. Limits are shared across the whole site."
        : "Not connected. The forms are still limited, but each server keeps its own count, so the limit is looser than it should be on a busy day.",
      settings: ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"],
    },
    {
      key: "email-notices",
      name: "Email notices (Resend)",
      purpose: "Sends you a short email when someone sends a sell request or a message, with a link to it here.",
      ready: notices,
      status: notices
        ? "Configured. Each email says who sent which form; read and reply here. If one does not arrive, the submission is still saved."
        : "Not configured. Nothing is emailed: check the Overview, Sell requests and Messages pages for new submissions. Add a Resend API key and the address to send the notices to. Until pokecap.ca is verified in Resend, the notices can only go to the address the Resend account was opened with.",
      settings: ["RESEND_API_KEY", "NOTIFY_EMAIL", "NOTIFY_FROM_EMAIL"],
    },
    {
      key: "analytics",
      name: "Visitor statistics (PostHog)",
      purpose: "Shows which pages people read. It only runs for visitors who agree to it.",
      ready: serverFeatures.posthog,
      status: serverFeatures.posthog
        ? "Connected. Nothing is recorded for a visitor until they accept."
        : "Not connected. The site works the same; you just have no visitor numbers.",
      settings: ["NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN"],
    },
    {
      key: "errors",
      name: "Error reports (Sentry)",
      purpose: "Tells whoever looks after the site when something breaks.",
      ready: serverFeatures.sentry,
      status: serverFeatures.sentry
        ? "Connected."
        : "Not connected. Errors still appear in the hosting logs, but nobody is told about them.",
      settings: ["NEXT_PUBLIC_SENTRY_DSN"],
    },
  ];
}
