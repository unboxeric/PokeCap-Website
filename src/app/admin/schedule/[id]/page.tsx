import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin/admin-shell";
import { DeleteControl } from "@/components/admin/delete-control";
import { EventForm } from "@/components/admin/event-form";
import { FormSection } from "@/components/admin/form-section";
import { PageHeader } from "@/components/admin/page-header";
import { SourceNotice } from "@/components/admin/source-notice";
import { PublishedBadge } from "@/components/admin/status-badge";
import { deleteEvent } from "@/lib/admin/actions";
import { formatEventDatesShort } from "@/lib/admin/format";
import { adminPage } from "@/lib/admin/guard";
import { dataSource, getEvent } from "@/lib/admin/queries";
import { isRowId } from "@/lib/admin/schemas";
import { isLive } from "@/lib/admin/schedule-groups";
import { siteConfig } from "@/config/site";
import { todayIn } from "@/lib/schedule/dates";

export const metadata: Metadata = { title: "Edit a date" };

type Params = Promise<{ id: string }>;

/** /admin/schedule/[id]: change, publish, unpublish or delete one schedule entry. */
export default function EditEventPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<AdminLoading label="Loading the schedule entry" />}>
      <EditEvent params={params} />
    </Suspense>
  );
}

async function EditEvent({ params }: { params: Params }) {
  const { id } = await params;
  const admin = await adminPage(isRowId(id) ? `/admin/schedule/${id}` : "/admin/schedule");
  // Anything that is not a database id cannot be an entry: do not even ask the database.
  if (!isRowId(id)) notFound();

  const event = await getEvent(admin, id);
  if (!event) notFound();

  const today = todayIn(siteConfig.timeZone);
  const live = isLive(event, today);

  return (
    <>
      <PageHeader
        title={event.title}
        back={{ href: "/admin/schedule", label: "Vending schedule" }}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <time dateTime={event.startsOn}>{formatEventDatesShort(event)}</time>
            <PublishedBadge published={event.published} ended={event.published && !live} />
          </span>
        }
      />
      <div className="max-w-3xl">
        <SourceNotice source={dataSource()} what="schedule entries" />
        <EventForm event={event} />

        <FormSection
          title="Delete this entry"
          description="Removes it from the website and from this list for good. To hide it but keep it, untick “Show on the website” above instead."
          tone="danger"
          className="mt-8"
        >
          <DeleteControl action={deleteEvent} id={event.id} question="Delete this schedule entry for good?" />
        </FormSection>
      </div>
    </>
  );
}
