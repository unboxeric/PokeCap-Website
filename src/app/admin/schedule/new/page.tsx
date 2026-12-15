import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin/admin-shell";
import { EventForm } from "@/components/admin/event-form";
import { PageHeader } from "@/components/admin/page-header";
import { SourceNotice } from "@/components/admin/source-notice";
import { adminPage } from "@/lib/admin/guard";
import { dataSource } from "@/lib/admin/queries";

export const metadata: Metadata = { title: "Add a date" };

/** /admin/schedule/new: add a show or market to the vending schedule. */
export default function NewEventPage() {
  return (
    <>
      <PageHeader
        title="Add a date"
        description="Only the name and the date are needed. Everything else can be filled in later."
        back={{ href: "/admin/schedule", label: "Vending schedule" }}
      />
      <Suspense fallback={<AdminLoading label="Loading the form" />}>
        <NewEvent />
      </Suspense>
    </>
  );
}

async function NewEvent() {
  await adminPage("/admin/schedule/new");
  return (
    <div className="max-w-3xl">
      <SourceNotice source={dataSource()} what="schedule entries" />
      <EventForm />
    </div>
  );
}
