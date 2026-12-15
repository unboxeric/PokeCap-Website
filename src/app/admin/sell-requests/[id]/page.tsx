import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowSquareOutIcon, EnvelopeSimpleIcon } from "@phosphor-icons/react/dist/ssr";
import { AdminLoading } from "@/components/admin/admin-shell";
import { DeleteControl } from "@/components/admin/delete-control";
import { Detail, DetailList } from "@/components/admin/detail-list";
import { FormSection } from "@/components/admin/form-section";
import { PageHeader } from "@/components/admin/page-header";
import { SellRecordForm } from "@/components/admin/sell-record-form";
import { SourceNotice } from "@/components/admin/source-notice";
import { SubmissionStatusBadge } from "@/components/admin/status-badge";
import { capClass } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { deleteSellRequest } from "@/lib/admin/actions";
import { formatCount, formatDateTime } from "@/lib/admin/format";
import { adminPage } from "@/lib/admin/guard";
import { replyMailto, safeHttpsHref } from "@/lib/admin/links";
import { dataSource, getSellRequest } from "@/lib/admin/queries";
import { isRowId } from "@/lib/admin/schemas";
import { COLLECTION_TYPES, PAYOUT_LABELS, optionLabel } from "@/lib/forms/options";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Sell request" };

type Params = Promise<{ id: string }>;

/** /admin/sell-requests/[id]: one sell request, with the owner's own status, offer and notes. */
export default function SellRequestPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<AdminLoading label="Loading the sell request" />}>
      <SellRequest params={params} />
    </Suspense>
  );
}

async function SellRequest({ params }: { params: Params }) {
  const { id } = await params;
  const admin = await adminPage(isRowId(id) ? `/admin/sell-requests/${id}` : "/admin/sell-requests");
  if (!isRowId(id)) notFound();

  const request = await getSellRequest(admin, id);
  if (!request) notFound();

  // Everything below that came from the visitor is shown as plain text. The
  // only thing made clickable is a photo link that passes the https check.
  const photoHref = safeHttpsHref(request.photoLink);
  // The subject is our own wording; nothing the visitor wrote goes into the link.
  const mailto = replyMailto(request.email, `Your cards and ${siteConfig.name}`);

  return (
    <>
      <PageHeader
        title={`Sell request from ${request.name}`}
        back={{ href: "/admin/sell-requests", label: "Sell requests" }}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span>Received {formatDateTime(request.createdAt)}</span>
            <SubmissionStatusBadge status={request.status} />
          </span>
        }
      />
      <SourceNotice source={dataSource()} what="sell request" />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <FormSection title="What they sent">
            <DetailList>
              <Detail label="Name">{request.name}</Detail>
              <Detail label="Email">{request.email}</Detail>
              <Detail label="Selling">{optionLabel(COLLECTION_TYPES, request.collectionType)}</Detail>
              <Detail label="Roughly how many">
                {request.estimatedCount === null ? "Not given" : formatCount(request.estimatedCount)}
              </Detail>
              <Detail label="In their words" multiline>
                {request.description}
              </Detail>
              <Detail label="Photos">
                {photoHref ? (
                  // Typed in by a stranger: no trust passed on, and no access to this window.
                  <a href={photoHref} target="_blank" rel="noopener noreferrer nofollow" className="link">
                    {photoHref}
                    <span className="visually-hidden"> (opens in a new tab)</span>
                    <ArrowSquareOutIcon
                      aria-hidden="true"
                      weight="bold"
                      className="ml-1 inline size-4 align-[-0.15em]"
                    />
                  </a>
                ) : request.photoLink ? (
                  <>
                    {request.photoLink}
                    <span className="mt-1 block text-[0.9rem] text-ink-soft">
                      Shown as text because it is not a secure (https) link. Take care before opening it.
                    </span>
                  </>
                ) : (
                  "No link given"
                )}
              </Detail>
              <Detail label="Would like to be paid">
                {optionLabel(PAYOUT_LABELS, request.preferredPayout) || "Not given"}
              </Detail>
              <Detail label="Last changed">{formatDateTime(request.updatedAt)}</Detail>
            </DetailList>
          </FormSection>

          <FormSection
            title="Reply"
            description="Opens your own email app with their address filled in. Nothing is sent from this website."
          >
            {mailto ? (
              <a href={mailto} className={capClass({ tone: "lagoon" })}>
                <EnvelopeSimpleIcon aria-hidden="true" weight="bold" className="size-5" />
                Reply by email
              </a>
            ) : (
              <p>
                Their address has unusual characters in it, so it is not made into a link. Copy it from “What they sent”
                above and check it before you write.
              </p>
            )}
          </FormSection>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <FormSection
            title="Your records"
            description={
              request.offerCents === null
                ? "Never shown on the website or to the seller."
                : `Never shown on the website or to the seller. Offer on record: ${formatMoney(request.offerCents)}.`
            }
          >
            <SellRecordForm
              id={request.id}
              status={request.status}
              offerCents={request.offerCents}
              adminNotes={request.adminNotes}
            />
          </FormSection>

          <FormSection
            title="Delete this request"
            description="Removes everything they sent, and your notes, for good."
            tone="danger"
          >
            <DeleteControl action={deleteSellRequest} id={request.id} question="Delete this sell request for good?" />
          </FormSection>
        </div>
      </div>
    </>
  );
}
