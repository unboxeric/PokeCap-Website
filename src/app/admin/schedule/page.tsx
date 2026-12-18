import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowSquareOutIcon,
  CalendarDotsIcon,
  EyeIcon,
  EyeSlashIcon,
  PencilSimpleIcon,
  PlusIcon,
} from "@phosphor-icons/react/dist/ssr";
import { ActionButton } from "@/components/admin/action-button";
import { AdminLoading } from "@/components/admin/admin-shell";
import { DataTable, type Column } from "@/components/admin/data-table";
import { EmptyState } from "@/components/admin/empty-state";
import { FlashNotice } from "@/components/admin/flash-notice";
import { PageHeader } from "@/components/admin/page-header";
import { SourceNotice } from "@/components/admin/source-notice";
import { PublishedBadge } from "@/components/admin/status-badge";
import { ButtonLink, capClass } from "@/components/ui/button";
import { setEventPublished } from "@/lib/admin/actions";
import { formatEventDatesShort } from "@/lib/admin/format";
import { adminPage } from "@/lib/admin/guard";
import { noticeFor } from "@/lib/admin/notices";
import { listEvents } from "@/lib/admin/queries";
import type { AdminVendingEvent } from "@/lib/schedule/types";
import { plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Vending schedule" };

type SearchParams = Promise<{ notice?: string | string[] }>;

/** How many finished entries the "Past dates" list shows. Older ones stay in the database. */
const PAST_SHOWN = 30;

/** /admin/schedule: the shows and markets on the public schedule page, and the drafts only the owner sees. */
export default function AdminSchedulePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader
        title="Vending schedule"
        description="The shows and markets where you have a table. Published dates appear on the website straight away; drafts stay here until you publish them."
        actions={
          <>
            <a href="/schedule" target="_blank" rel="noopener" className={capClass({ tone: "paper" })}>
              View on the site
              <span className="visually-hidden"> (opens in a new tab)</span>
              <ArrowSquareOutIcon aria-hidden="true" weight="bold" className="size-4" />
            </a>
            <ButtonLink href="/admin/schedule/new" tone="lagoon">
              <PlusIcon aria-hidden="true" weight="bold" className="size-4" />
              Add a date
            </ButtonLink>
          </>
        }
      />
      <Suspense fallback={<AdminLoading label="Loading the schedule" />}>
        <Schedule searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const SECTION_HEADING = "font-display text-[1.12rem] leading-tight font-semibold";

function columns(kind: "upcoming" | "draft" | "past"): Column<AdminVendingEvent>[] {
  return [
    {
      key: "date",
      header: "Date",
      className: "whitespace-nowrap",
      cell: (event) => <time dateTime={event.startsOn}>{formatEventDatesShort(event)}</time>,
    },
    {
      key: "title",
      header: "Name and place",
      rowHeader: true,
      className: "min-w-[12rem]",
      // The place sits under the name, which leaves room for the buttons. The name is a link to the
      // entry, so it can be opened on a phone without scrolling the table sideways to the buttons.
      cell: (event) => (
        <>
          <Link href={`/admin/schedule/${event.id}`} className="link inline-flex min-h-11 items-center">
            {event.title}
          </Link>
          <span className="block text-[0.92rem] font-normal text-ink-soft">
            {[event.venue, event.city].filter(Boolean).join(", ") || "No place filled in"}
          </span>
        </>
      ),
    },
    {
      key: "status",
      header: "On the website",
      className: "whitespace-nowrap",
      cell: (event) => <PublishedBadge published={event.published} ended={kind === "past"} />,
    },
    {
      key: "actions",
      header: "What you can do",
      headerHidden: true,
      className: "whitespace-nowrap",
      cell: (event) => (
        <div className="flex items-start justify-end gap-2">
          <Link href={`/admin/schedule/${event.id}`} className={capClass({ tone: "paper", size: "sm" })}>
            <PencilSimpleIcon aria-hidden="true" weight="bold" className="size-4" />
            Edit
            <span className="visually-hidden"> {event.title}</span>
          </Link>
          {kind === "past" ? null : (
            <ActionButton
              action={setEventPublished}
              fields={{ id: event.id, published: event.published ? "false" : "true" }}
              pendingLabel={event.published ? "Moving" : "Publishing"}
              tone={event.published ? "paper" : "aqua"}
              context={event.title}
              align="end"
            >
              {event.published ? (
                <>
                  <EyeSlashIcon aria-hidden="true" weight="bold" className="size-4" />
                  Move to drafts
                </>
              ) : (
                <>
                  <EyeIcon aria-hidden="true" weight="bold" className="size-4" />
                  Publish
                </>
              )}
            </ActionButton>
          )}
        </div>
      ),
    },
  ];
}

async function Schedule({ searchParams }: { searchParams: SearchParams }) {
  const admin = await adminPage("/admin/schedule");
  const [{ notice: noticeCode }, schedule] = await Promise.all([searchParams, listEvents(admin)]);
  const notice = noticeFor(noticeCode);
  const past = schedule.past.slice(0, PAST_SHOWN);

  return (
    <div className="flex flex-col gap-7">
      <div>
        {notice ? <FlashNotice notice={notice} /> : null}
        <SourceNotice source={schedule.source} what="schedule entries" />

        <section aria-labelledby="schedule-upcoming">
          <h2 id="schedule-upcoming" className={SECTION_HEADING}>
            Coming up on the website
          </h2>
          <p className="mt-1 mb-3 text-[0.95rem] text-ink">
            {schedule.upcoming.length > 0
              ? `Visitors see ${schedule.upcoming.length === 1 ? "this date" : `these ${schedule.upcoming.length} dates`} on the schedule page, soonest first.`
              : "Visitors are told that no dates have been announced yet."}
          </p>
          {schedule.upcoming.length > 0 ? (
            <DataTable
              caption="Published dates that are still to come"
              captionHidden
              rows={schedule.upcoming}
              rowKey={(event) => event.id}
              columns={columns("upcoming")}
              minWidth="min-w-[44rem]"
            />
          ) : (
            <EmptyState
              title="Nothing coming up on the website"
              icon={CalendarDotsIcon}
              action={
                <ButtonLink href="/admin/schedule/new" tone="lagoon">
                  Add a date
                </ButtonLink>
              }
            >
              <p>Add the next show you are vending at, or publish one of your drafts.</p>
            </EmptyState>
          )}
        </section>
      </div>

      <section aria-labelledby="schedule-drafts">
        <h2 id="schedule-drafts" className={SECTION_HEADING}>
          Drafts
        </h2>
        <p className="mt-1 mb-3 text-[0.95rem] text-ink">Only you can see these. Publish one when it is ready.</p>
        {schedule.drafts.length > 0 ? (
          <DataTable
            caption="Drafts, which are not on the website"
            captionHidden
            rows={schedule.drafts}
            rowKey={(event) => event.id}
            columns={columns("draft")}
            minWidth="min-w-[44rem]"
          />
        ) : (
          <p className="rounded-2xl border-2 border-dashed border-pine/30 bg-paper/60 px-4 py-3 text-ink-soft">
            No drafts.
          </p>
        )}
      </section>

      <section aria-labelledby="schedule-past">
        <h2 id="schedule-past" className={SECTION_HEADING}>
          Past dates
        </h2>
        {schedule.past.length > 0 ? (
          <details className="mt-1">
            <summary className="link inline-flex min-h-11 cursor-pointer items-center">
              Show {plural(schedule.past.length, "past date")}
            </summary>
            <p className="mt-1 mb-3 text-[0.95rem] text-ink">
              These have finished, so the website no longer shows them.
              {schedule.past.length > past.length ? ` The ${past.length} most recent are listed.` : ""}
            </p>
            <DataTable
              caption="Published dates that have finished, most recent first"
              captionHidden
              rows={past}
              rowKey={(event) => event.id}
              columns={columns("past")}
              minWidth="min-w-[36rem]"
            />
          </details>
        ) : (
          <p className="mt-1 text-[0.95rem] text-ink">
            None yet. A published date moves here by itself the day after it ends.
          </p>
        )}
      </section>
    </div>
  );
}
