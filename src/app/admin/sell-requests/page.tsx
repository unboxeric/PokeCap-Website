import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin/admin-shell";
import { DataTable } from "@/components/admin/data-table";
import { EmptyState } from "@/components/admin/empty-state";
import { FlashNotice } from "@/components/admin/flash-notice";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { SourceNotice } from "@/components/admin/source-notice";
import { StatusFilter } from "@/components/admin/status-filter";
import { SubmissionStatusBadge } from "@/components/admin/status-badge";
import { formatCount, formatDay } from "@/lib/admin/format";
import { adminPage } from "@/lib/admin/guard";
import { noticeFor } from "@/lib/admin/notices";
import { firstValue, listHref, parsePage } from "@/lib/admin/paging";
import { listSellRequests } from "@/lib/admin/queries";
import { SUBMISSION_STATUSES, SUBMISSION_STATUS_INFO, isSubmissionStatus } from "@/lib/admin/statuses";
import { COLLECTION_TYPES, optionLabel } from "@/lib/forms/options";

export const metadata: Metadata = { title: "Sell requests" };

const PATH = "/admin/sell-requests";

type SearchParams = Promise<{ status?: string | string[]; page?: string | string[]; notice?: string | string[] }>;

/** /admin/sell-requests: everything sent through the "Sell us your cards" form. */
export default function SellRequestsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader
        title="Sell requests"
        description="What people have sent through the “Sell us your cards” form. New ones are at the top; open one to read it, reply and keep your own notes."
      />
      <Suspense fallback={<AdminLoading label="Loading the sell requests" />}>
        <SellRequests searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function SellRequests({ searchParams }: { searchParams: SearchParams }) {
  // Independent, so both are read at once.
  const [admin, query] = await Promise.all([adminPage(PATH), searchParams]);
  // Only a status from the fixed list narrows the list; anything else in the address is ignored.
  const wanted = firstValue(query.status);
  const status = isSubmissionStatus(wanted) ? wanted : null;
  const listing = await listSellRequests(admin, { status, page: parsePage(query.page) });
  const notice = noticeFor(query.notice);

  return (
    <>
      {notice ? <FlashNotice notice={notice} /> : null}
      <SourceNotice source={listing.source} what="sell requests" />

      <StatusFilter
        label="Show sell requests"
        options={[
          { href: PATH, label: "All", current: status === null },
          ...SUBMISSION_STATUSES.map((value) => ({
            href: listHref(PATH, { status: value }),
            label: SUBMISSION_STATUS_INFO[value].label,
            current: status === value,
          })),
        ]}
      />

      {listing.rows.length > 0 ? (
        <>
          <DataTable
            caption={
              status ? `Sell requests with the status ${SUBMISSION_STATUS_INFO[status].label}` : "All sell requests"
            }
            captionHidden
            rows={listing.rows}
            rowKey={(request) => request.id}
            columns={[
              {
                key: "from",
                header: "From",
                rowHeader: true,
                className: "min-w-[11rem]",
                cell: (request) => (
                  <Link href={`${PATH}/${request.id}`} className="link inline-flex min-h-11 items-center">
                    {request.name}
                  </Link>
                ),
              },
              {
                key: "what",
                header: "Selling",
                cell: (request) => optionLabel(COLLECTION_TYPES, request.collectionType),
              },
              {
                key: "count",
                header: "Roughly how many",
                className: "tabular text-right whitespace-nowrap",
                cell: (request) =>
                  request.estimatedCount === null ? (
                    <span className="text-ink-soft">Not given</span>
                  ) : (
                    formatCount(request.estimatedCount)
                  ),
              },
              {
                key: "received",
                header: "Received",
                className: "whitespace-nowrap",
                cell: (request) => formatDay(request.createdAt),
              },
              {
                key: "status",
                header: "Status",
                className: "whitespace-nowrap",
                cell: (request) => <SubmissionStatusBadge status={request.status} />,
              },
            ]}
          />
          <Pagination
            page={listing.page}
            pageCount={listing.pageCount}
            total={listing.total}
            noun="sell request"
            hrefFor={(page) => listHref(PATH, { status, page })}
          />
        </>
      ) : (
        <EmptyState
          title={
            status
              ? `No sell requests are ${SUBMISSION_STATUS_INFO[status].label.toLowerCase()}`
              : "No sell requests yet"
          }
        >
          <p>
            {status
              ? "Choose “All” above to see the others."
              : "They appear here when someone sends the “Sell us your cards” form."}
          </p>
        </EmptyState>
      )}
    </>
  );
}
