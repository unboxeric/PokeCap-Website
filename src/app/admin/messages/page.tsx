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
import { MessageStatusBadge } from "@/components/admin/status-badge";
import { formatDay } from "@/lib/admin/format";
import { adminPage } from "@/lib/admin/guard";
import { noticeFor } from "@/lib/admin/notices";
import { firstValue, listHref, parsePage } from "@/lib/admin/paging";
import { listMessages } from "@/lib/admin/queries";
import { MESSAGE_STATUSES, MESSAGE_STATUS_INFO, isMessageStatus } from "@/lib/admin/statuses";
import { CONTACT_TOPICS, optionLabel } from "@/lib/forms/options";

export const metadata: Metadata = { title: "Messages" };

const PATH = "/admin/messages";

type SearchParams = Promise<{ status?: string | string[]; page?: string | string[]; notice?: string | string[] }>;

/** /admin/messages: everything sent through the contact form. */
export default function MessagesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader
        title="Messages"
        description="What people have sent through the contact form. Unread ones are at the top; open one to read it and reply."
      />
      <Suspense fallback={<AdminLoading label="Loading the messages" />}>
        <Messages searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Messages({ searchParams }: { searchParams: SearchParams }) {
  // Independent, so both are read at once.
  const [admin, query] = await Promise.all([adminPage(PATH), searchParams]);
  const wanted = firstValue(query.status);
  const status = isMessageStatus(wanted) ? wanted : null;
  const listing = await listMessages(admin, { status, page: parsePage(query.page) });
  const notice = noticeFor(query.notice);

  return (
    <>
      {notice ? <FlashNotice notice={notice} /> : null}
      <SourceNotice source={listing.source} what="messages" />

      <StatusFilter
        label="Show messages"
        options={[
          { href: PATH, label: "All", current: status === null },
          ...MESSAGE_STATUSES.map((value) => ({
            href: listHref(PATH, { status: value }),
            label: MESSAGE_STATUS_INFO[value].label,
            current: status === value,
          })),
        ]}
      />

      {listing.rows.length > 0 ? (
        <>
          <DataTable
            caption={status ? `Messages with the status ${MESSAGE_STATUS_INFO[status].label}` : "All messages"}
            captionHidden
            rows={listing.rows}
            rowKey={(message) => message.id}
            columns={[
              {
                key: "from",
                header: "From",
                rowHeader: true,
                className: "min-w-[11rem]",
                cell: (message) => (
                  <Link href={`${PATH}/${message.id}`} className="link inline-flex min-h-11 items-center">
                    {message.name}
                  </Link>
                ),
              },
              { key: "topic", header: "About", cell: (message) => optionLabel(CONTACT_TOPICS, message.topic) },
              {
                key: "preview",
                header: "Starts",
                className: "min-w-[14rem] text-ink-soft [overflow-wrap:anywhere]",
                // The start of what they wrote, as plain text.
                cell: (message) => message.preview,
              },
              {
                key: "received",
                header: "Received",
                className: "whitespace-nowrap",
                cell: (message) => formatDay(message.createdAt),
              },
              {
                key: "status",
                header: "Status",
                className: "whitespace-nowrap",
                cell: (message) => <MessageStatusBadge status={message.status} />,
              },
            ]}
          />
          <Pagination
            page={listing.page}
            pageCount={listing.pageCount}
            total={listing.total}
            noun="message"
            hrefFor={(page) => listHref(PATH, { status, page })}
          />
        </>
      ) : (
        <EmptyState
          title={status ? `No messages are ${MESSAGE_STATUS_INFO[status].label.toLowerCase()}` : "No messages yet"}
        >
          <p>
            {status ? "Choose “All” above to see the others." : "They appear here when someone sends the contact form."}
          </p>
        </EmptyState>
      )}
    </>
  );
}
