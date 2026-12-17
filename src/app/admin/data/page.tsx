import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin/admin-shell";
import { DataTable } from "@/components/admin/data-table";
import { FormSection } from "@/components/admin/form-section";
import { PageHeader } from "@/components/admin/page-header";
import { PurgeControl } from "@/components/admin/purge-control";
import { SourceNotice } from "@/components/admin/source-notice";
import { siteConfig } from "@/config/site";
import { deleteSubmissionsPastRetention } from "@/lib/admin/data-actions";
import { getDataLog, type StoredTable } from "@/lib/admin/data-log";
import { formatCount, formatDay } from "@/lib/admin/format";
import { adminPage } from "@/lib/admin/guard";

export const metadata: Metadata = { title: "Stored data" };

/**
 * /admin/data: what the two forms have saved, how old it is, and a way to
 * delete what is past the keeping period the privacy page promises. Counts
 * and dates only: nothing anybody wrote appears on this page.
 */
export default function DataPage() {
  return (
    <>
      <PageHeader
        title="Stored data"
        description="How much the forms have saved, how old it is, and a way to clear out what you have promised not to keep. This page only shows counts and dates, never what anybody wrote."
      />
      <Suspense fallback={<AdminLoading label="Counting what is stored" />}>
        <StoredData />
      </Suspense>
    </>
  );
}

async function StoredData() {
  const admin = await adminPage("/admin/data");
  const log = await getDataLog(admin);
  const period = log.period;
  const pastTotal = log.tables.reduce((sum, table) => sum + (table.pastRetention ?? 0), 0);

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <SourceNotice source={log.source} what="submissions" />

      <section aria-labelledby="data-stored">
        <h2 id="data-stored" className="font-display text-[1.12rem] leading-tight font-semibold">
          What is stored
        </h2>
        <p className="mt-1 mb-3 max-w-[70ch] text-[0.95rem] text-ink">
          Everything people send through the two forms on the site. Nothing else about visitors is kept in the
          database.
        </p>
        <DataTable<StoredTable>
          caption="Submissions stored, per form"
          captionHidden
          minWidth="min-w-[34rem]"
          rows={log.tables}
          rowKey={(table) => table.table}
          columns={[
            {
              key: "form",
              header: "Form",
              rowHeader: true,
              className: "min-w-[10rem]",
              cell: (table) => (
                <Link href={table.href} className="link inline-flex min-h-11 items-center font-bold">
                  {table.label}
                </Link>
              ),
            },
            {
              key: "total",
              header: "Stored",
              className: "whitespace-nowrap",
              cell: (table) => formatCount(table.total),
            },
            {
              key: "oldest",
              header: "Oldest sent",
              className: "whitespace-nowrap",
              cell: (table) => (table.oldest ? formatDay(table.oldest) : "None stored"),
            },
            {
              key: "past",
              header: period ? `Older than ${period.label}` : "Past the keeping period",
              className: "whitespace-nowrap",
              cell: (table) => (table.pastRetention === null ? "No period set" : formatCount(table.pastRetention)),
            },
          ]}
        />
      </section>

      {period && log.cutoff ? (
        <FormSection
          tone="danger"
          title={`Delete submissions older than ${period.label}`}
          description={
            <>
              The privacy page tells visitors: “We keep what you send us for {siteConfig.legal.submissionRetention}.”
              This deletes every sell request and message whose last contact was before{" "}
              <strong className="text-ink">{formatDay(log.cutoff)}</strong>. It cannot be undone.
            </>
          }
        >
          <div className="flex flex-col gap-4">
            <p className="max-w-[62ch]">
              {pastTotal > 0
                ? `${formatCount(pastTotal)} ${pastTotal === 1 ? "submission is" : "submissions are"} older than ${period.label} today.`
                : `Nothing is older than ${period.label} today, so there is nothing to delete yet.`}
            </p>
            <p className="max-w-[62ch] text-[0.95rem] text-ink-soft">
              “Last contact” is the later of the day it was sent and the day you last changed it (a sell request’s
              status, offer or notes). For a contact message it is the day it was sent. If someone asks you to delete
              their details sooner, open their request or message and delete it there.
            </p>
            <PurgeControl action={deleteSubmissionsPastRetention} periodLabel={period.label} />
          </div>
        </FormSection>
      ) : (
        <FormSection title="Deleting old submissions">
          <p className="max-w-[62ch]">
            No keeping period is set, so this page does not offer to delete anything by age. Add one to{" "}
            <code className="rounded-md bg-foam px-1 py-0.5 text-[0.85rem]">legal.submissionRetention</code> in
            src/config/site.ts, for example “up to 2 years after our last contact with you”.
          </p>
        </FormSection>
      )}
    </div>
  );
}
