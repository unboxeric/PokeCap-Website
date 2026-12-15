import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckCircleIcon, CircleDashedIcon } from "@phosphor-icons/react/dist/ssr";
import { AdminLoading } from "@/components/admin/admin-shell";
import { DataTable } from "@/components/admin/data-table";
import { FormSection } from "@/components/admin/form-section";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { siteConfig } from "@/config/site";
import { adminPage } from "@/lib/admin/guard";
import { ownerChecks, ownerTodos } from "@/lib/admin/owner-todos";
import { setupItems } from "@/lib/admin/setup";
import { plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Setup" };

/** /admin/setup: which services are connected, and which business details are still to fill in. */
export default function SetupPage() {
  return (
    <>
      <PageHeader
        title="Setup"
        description="What is connected, what is still to do, and the details about the business that the site is waiting for. This page only shows yes or no: it never shows a key or a password."
      />
      <Suspense fallback={<AdminLoading label="Checking the setup" />}>
        <Setup />
      </Suspense>
    </>
  );
}

async function Setup() {
  await adminPage("/admin/setup");
  const items = setupItems();
  const ready = items.filter((item) => item.ready).length;
  // Read from the config each time the page is drawn, so a value that has been filled in drops off the list.
  const todos = ownerTodos(siteConfig);
  const checks = ownerChecks(siteConfig);

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <FormSection
        title="Services"
        description={`${ready} of ${items.length} are set up. The settings named below are added in Vercel, under Settings, then Environment Variables; the site picks them up on its next deploy.`}
      >
        <ul className="flex flex-col divide-y divide-pine/15">
          {items.map((item) => (
            <li key={item.key} className="flex gap-3 py-3.5 first:pt-0 last:pb-0">
              {item.ready ? (
                <CheckCircleIcon aria-hidden="true" weight="fill" className="mt-0.5 size-6 shrink-0 text-leaf" />
              ) : (
                <CircleDashedIcon aria-hidden="true" weight="bold" className="mt-0.5 size-6 shrink-0 text-caramel-deep" />
              )}
              <div className="min-w-0">
                <h3 className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-sans text-[1.02rem] leading-snug font-bold tracking-normal">
                  {item.name}
                  <StatusBadge tone={item.ready ? "leaf" : "butter"}>{item.ready ? "Set up" : "To do"}</StatusBadge>
                </h3>
                <p className="mt-0.5 text-ink-soft">{item.purpose}</p>
                <p className="mt-1">{item.status}</p>
                <p className="mt-1 text-[0.9rem] text-ink-soft [overflow-wrap:anywhere]">
                  {plural(item.settings.length, "Setting")}:{" "}
                  {item.settings.map((setting, index) => (
                    <span key={setting}>
                      {index > 0 ? ", " : ""}
                      <code className="rounded-md bg-foam px-1 py-0.5 text-[0.85rem] text-ink">{setting}</code>
                    </span>
                  ))}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </FormSection>

      <section aria-labelledby="setup-todos">
        <h2 id="setup-todos" className="font-display text-[1.12rem] leading-tight font-semibold">
          Business details still to fill in
        </h2>
        <p className="mt-1 mb-3 max-w-[70ch] text-[0.95rem] text-ink-soft">
          {todos.length > 0
            ? `${plural(todos.length, "detail")} in the file src/config/site.ts ${todos.length === 1 ? "is" : "are"} still empty. The site never guesses: until a detail is filled in it leaves it out or says so. Each one is marked TODO(owner) in that file.`
            : "Every detail in src/config/site.ts is filled in."}
        </p>
        {todos.length > 0 ? (
          <DataTable
            caption="Business details that are still empty"
            captionHidden
            rows={todos}
            rowKey={(todo) => todo.path}
            columns={[
              {
                key: "label",
                header: "What is needed",
                rowHeader: true,
                className: "max-w-[22rem] min-w-[13rem] whitespace-normal",
                cell: (todo) => todo.label,
              },
              {
                key: "meanwhile",
                header: "What the site does for now",
                className: "max-w-[24rem] min-w-[14rem] whitespace-normal text-ink-soft",
                cell: (todo) => todo.meanwhile,
              },
              {
                key: "path",
                header: "Name in the file",
                cell: (todo) => <code className="rounded-md bg-foam px-1 py-0.5 text-[0.85rem]">{todo.path}</code>,
              },
            ]}
          />
        ) : null}
      </section>

      <section aria-labelledby="setup-checks">
        <h2 id="setup-checks" className="font-display text-[1.12rem] leading-tight font-semibold">
          Worth reading over
        </h2>
        <p className="mt-1 mb-3 max-w-[70ch] text-[0.95rem] text-ink-soft">
          These are filled in, but with a first guess. Check that each one is right for you.
        </p>
        <DataTable
          caption="Details that are filled in and should be confirmed"
          captionHidden
          rows={checks}
          rowKey={(check) => check.path}
          columns={[
            {
              key: "label",
              header: "Detail",
              rowHeader: true,
              className: "max-w-[22rem] min-w-[13rem] whitespace-normal",
              cell: (check) => check.label,
            },
            {
              key: "value",
              header: "The site says",
              className: "max-w-[22rem] whitespace-normal [overflow-wrap:anywhere]",
              cell: (check) => check.value,
            },
            {
              key: "path",
              header: "Name in the file",
              cell: (check) => <code className="rounded-md bg-foam px-1 py-0.5 text-[0.85rem]">{check.path}</code>,
            },
          ]}
        />
      </section>
    </div>
  );
}
