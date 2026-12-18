import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  CalendarCheckIcon,
  CalendarDotsIcon,
  EnvelopeSimpleIcon,
  HandCoinsIcon,
  SparkleIcon,
} from "@phosphor-icons/react/dist/ssr";
import { AdminLoading } from "@/components/admin/admin-shell";
import { DataTable } from "@/components/admin/data-table";
import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { SourceNotice } from "@/components/admin/source-notice";
import { StatTile } from "@/components/admin/stat-tile";
import { MessageStatusBadge, SubmissionStatusBadge } from "@/components/admin/status-badge";
import { WeeklyRequests } from "@/components/admin/weekly-requests";
import { ButtonLink } from "@/components/ui/button";
import { formatDay, formatEventDatesShort } from "@/lib/admin/format";
import { adminPage } from "@/lib/admin/guard";
import { getOverview } from "@/lib/admin/queries";
import { COLLECTION_TYPES, CONTACT_TOPICS, optionLabel } from "@/lib/forms/options";

export const metadata: Metadata = { title: "Overview" };

/** /admin: what needs the owner today, at a glance. */
export default function AdminOverviewPage() {
  return (
    <>
      <PageHeader
        title="Overview"
        description="What is waiting for you, where you are vending next, and how many sell requests have been coming in."
      />
      <Suspense fallback={<AdminLoading label="Loading the overview" />}>
        <Overview />
      </Suspense>
    </>
  );
}

const PANEL = "rounded-[1.125rem] border-2 border-pine/25 bg-paper p-4 sm:p-5";
const PANEL_HEADING = "font-display text-[1.12rem] leading-tight font-semibold";

async function Overview() {
  const admin = await adminPage("/admin");
  const overview = await getOverview(admin);

  return (
    <div className="flex flex-col gap-5">
      <SourceNotice source={overview.source} what="numbers, dates, requests and messages" />

      <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
        <li>
          <StatTile
            label="New sell requests"
            value={overview.newSellRequests}
            note={overview.newSellRequests > 0 ? "Waiting for a first look" : "Nothing waiting"}
            icon={SparkleIcon}
            href="/admin/sell-requests?status=new"
            highlight={overview.newSellRequests > 0}
          />
        </li>
        <li>
          <StatTile
            label="Unread messages"
            value={overview.unreadMessages}
            note={overview.unreadMessages > 0 ? "Not read yet" : "All read"}
            icon={EnvelopeSimpleIcon}
            href="/admin/messages?status=new"
            highlight={overview.unreadMessages > 0}
          />
        </li>
        <li>
          <StatTile
            label="Upcoming dates on the website"
            value={overview.upcomingDates}
            note={overview.upcomingDates > 0 ? "Published and still to come" : "The schedule page is empty"}
            icon={CalendarCheckIcon}
            href="/admin/schedule"
          />
        </li>
        <li>
          <StatTile
            label="Sell requests, last 30 days"
            value={overview.recentSellRequests}
            note="Counting today"
            icon={HandCoinsIcon}
            href="/admin/sell-requests"
          />
        </li>
      </ul>

      <section aria-labelledby="overview-dates" className={PANEL}>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id="overview-dates" className={PANEL_HEADING}>
            Next vending dates
          </h2>
          <Link href="/admin/schedule" className="link inline-flex min-h-11 items-center text-[0.95rem]">
            Edit the schedule
          </Link>
        </div>
        {overview.nextEvents.length > 0 ? (
          <ul className="mt-2 flex flex-col divide-y divide-pine/15">
            {overview.nextEvents.map((event) => (
              <li
                key={event.id}
                // Baseline: the date lines up with the name, whose link is 44px tall.
                className="grid grid-cols-1 items-baseline gap-x-4 gap-y-0.5 py-2.5 last:pb-0 sm:grid-cols-[11rem_minmax(0,1fr)]"
              >
                <time dateTime={event.startsOn} className="font-bold">
                  {formatEventDatesShort(event)}
                </time>
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  <Link href={`/admin/schedule/${event.id}`} className="link inline-flex min-h-11 items-center">
                    {event.title}
                  </Link>
                  {event.venue || event.city ? (
                    <span className="text-ink-soft"> at {[event.venue, event.city].filter(Boolean).join(", ")}</span>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3">
            <EmptyState
              title="No dates on the website"
              icon={CalendarDotsIcon}
              action={
                <ButtonLink href="/admin/schedule/new" tone="lagoon">
                  Add a date
                </ButtonLink>
              }
            >
              <p>The schedule page tells visitors that no dates have been announced yet.</p>
            </EmptyState>
          </div>
        )}
      </section>

      <WeeklyRequests weeks={overview.weeks} headingId="overview-weekly" />

      <div className="grid grid-cols-1 gap-5 2xl:grid-cols-2">
        <section aria-labelledby="overview-sell">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4">
            <h2 id="overview-sell" className={PANEL_HEADING}>
              Newest sell requests
            </h2>
            <Link href="/admin/sell-requests" className="link inline-flex min-h-11 items-center text-[0.95rem]">
              See all sell requests
            </Link>
          </div>
          {overview.latestSellRequests.length > 0 ? (
            <DataTable
              caption="The five newest sell requests"
              captionHidden
              rows={overview.latestSellRequests}
              rowKey={(request) => request.id}
              columns={[
                {
                  key: "from",
                  header: "From",
                  rowHeader: true,
                  className: "min-w-[11rem]",
                  cell: (request) => (
                    <Link
                      href={`/admin/sell-requests/${request.id}`}
                      className="link inline-flex min-h-11 items-center"
                    >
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
          ) : (
            <EmptyState title="No sell requests yet">
              <p>They appear here when someone sends the sell form.</p>
            </EmptyState>
          )}
        </section>

        <section aria-labelledby="overview-messages">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4">
            <h2 id="overview-messages" className={PANEL_HEADING}>
              Newest messages
            </h2>
            <Link href="/admin/messages" className="link inline-flex min-h-11 items-center text-[0.95rem]">
              See all messages
            </Link>
          </div>
          {overview.latestMessages.length > 0 ? (
            <DataTable
              caption="The five newest messages"
              captionHidden
              rows={overview.latestMessages}
              rowKey={(message) => message.id}
              columns={[
                {
                  key: "from",
                  header: "From",
                  rowHeader: true,
                  className: "min-w-[11rem]",
                  cell: (message) => (
                    <Link href={`/admin/messages/${message.id}`} className="link inline-flex min-h-11 items-center">
                      {message.name}
                    </Link>
                  ),
                },
                { key: "topic", header: "About", cell: (message) => optionLabel(CONTACT_TOPICS, message.topic) },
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
          ) : (
            <EmptyState title="No messages yet">
              <p>They appear here when someone sends the contact form.</p>
            </EmptyState>
          )}
        </section>
      </div>
    </div>
  );
}
