import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountHeader, AccountLoading, AccountPanel, DatabaseOffNotice } from "@/components/account/account-parts";
import { ManageSignInButton } from "@/components/account/manage-sign-in-button";
import { SettingsForm } from "@/components/account/settings-form";
import { SignOutButton } from "@/components/account/sign-out-button";
import { accountDataAvailable, getProfile } from "@/lib/account/queries";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Account settings" };

/** Profile details, sign-in details (handled by Clerk) and signing out. */
export default function SettingsPage() {
  return (
    <>
      <AccountHeader title="Settings" />
      <Suspense fallback={<AccountLoading label="Loading your settings" />}>
        <Settings />
      </Suspense>
    </>
  );
}

async function Settings() {
  const session = await requireUser("/account/settings");
  const profile = accountDataAvailable ? await getProfile(session) : null;

  return (
    <div className="flex flex-col gap-6">
      <AccountPanel heading="Your details" headingId="settings-details-heading">
        {accountDataAvailable ? (
          <SettingsForm
            profile={{
              displayName: profile?.displayName ?? null,
              marketingOptIn: profile?.marketingOptIn ?? false,
            }}
          />
        ) : (
          <DatabaseOffNotice what="Your details" />
        )}
      </AccountPanel>

      <AccountPanel heading="Email, password and security" headingId="settings-sign-in-heading" className="bg-foam">
        <p className="mb-4 max-w-[60ch] [overflow-wrap:anywhere]">
          {profile?.email ? (
            <>
              You sign in as <strong>{profile.email}</strong>.{" "}
            </>
          ) : null}
          Change your email address, your password or how you sign in. This opens in a window on this page.
        </p>
        <ManageSignInButton />
      </AccountPanel>

      <AccountPanel heading="Sign out" headingId="settings-sign-out-heading">
        <p className="mb-4 max-w-[60ch]">This signs you out on this device and takes you back to the home page.</p>
        <SignOutButton size="md" />
      </AccountPanel>
    </div>
  );
}
