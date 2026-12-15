import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArchiveIcon, EnvelopeOpenIcon, EnvelopeSimpleIcon, SparkleIcon } from "@phosphor-icons/react/dist/ssr";
import { ActionForm, ActionSubmit } from "@/components/admin/action-button";
import { AdminLoading } from "@/components/admin/admin-shell";
import { DeleteControl } from "@/components/admin/delete-control";
import { Detail, DetailList } from "@/components/admin/detail-list";
import { FormSection } from "@/components/admin/form-section";
import { PageHeader } from "@/components/admin/page-header";
import { SourceNotice } from "@/components/admin/source-notice";
import { MessageStatusBadge } from "@/components/admin/status-badge";
import { capClass } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { deleteMessage, setMessageStatus } from "@/lib/admin/actions";
import { formatDateTime } from "@/lib/admin/format";
import { adminPage } from "@/lib/admin/guard";
import { replyMailto } from "@/lib/admin/links";
import { dataSource, getMessage } from "@/lib/admin/queries";
import { isRowId } from "@/lib/admin/schemas";
import { MESSAGE_STATUS_INFO } from "@/lib/admin/statuses";
import { CONTACT_TOPICS, optionLabel } from "@/lib/forms/options";

export const metadata: Metadata = { title: "Message" };

type Params = Promise<{ id: string }>;

/** /admin/messages/[id]: one message from the contact form. */
export default function MessagePage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<AdminLoading label="Loading the message" />}>
      <Message params={params} />
    </Suspense>
  );
}

async function Message({ params }: { params: Params }) {
  const { id } = await params;
  const admin = await adminPage(isRowId(id) ? `/admin/messages/${id}` : "/admin/messages");
  if (!isRowId(id)) notFound();

  const message = await getMessage(admin, id);
  if (!message) notFound();

  // The subject is our own wording; nothing the visitor wrote goes into the link.
  const mailto = replyMailto(message.email, `Your message to ${siteConfig.name}`);

  return (
    <>
      <PageHeader
        title={`Message from ${message.name}`}
        back={{ href: "/admin/messages", label: "Messages" }}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span>Received {formatDateTime(message.createdAt)}</span>
            <MessageStatusBadge status={message.status} />
          </span>
        }
      />
      <SourceNotice source={dataSource()} what="message" />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <FormSection title="What they sent">
          {/* Everything here came from a visitor and is shown as plain text. */}
          <DetailList>
            <Detail label="Name">{message.name}</Detail>
            <Detail label="Email">{message.email}</Detail>
            <Detail label="About">{optionLabel(CONTACT_TOPICS, message.topic)}</Detail>
            <Detail label="Message" multiline>
              {message.message}
            </Detail>
          </DetailList>
        </FormSection>

        <div className="flex min-w-0 flex-col gap-5">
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
                and check it before you write.
              </p>
            )}
          </FormSection>

          <FormSection title="Keep track" description={MESSAGE_STATUS_INFO[message.status].hint}>
            {/* One form for all three, so the answer is still read out after the button pressed has gone. */}
            <ActionForm action={setMessageStatus} fields={{ id: message.id }}>
              <div className="flex flex-wrap items-start gap-2.5">
                {message.status !== "read" ? (
                  <ActionSubmit
                    name="status"
                    value="read"
                    pendingLabel="Saving"
                    tone={message.status === "new" ? "aqua" : "paper"}
                  >
                    <EnvelopeOpenIcon aria-hidden="true" weight="bold" className="size-4" />
                    {message.status === "archived" ? "Move back to read" : "Mark as read"}
                  </ActionSubmit>
                ) : null}
                {message.status !== "archived" ? (
                  <ActionSubmit name="status" value="archived" pendingLabel="Saving">
                    <ArchiveIcon aria-hidden="true" weight="bold" className="size-4" />
                    Archive
                  </ActionSubmit>
                ) : null}
                {message.status !== "new" ? (
                  <ActionSubmit name="status" value="new" pendingLabel="Saving">
                    <SparkleIcon aria-hidden="true" weight="bold" className="size-4" />
                    Mark as new
                  </ActionSubmit>
                ) : null}
              </div>
            </ActionForm>
          </FormSection>

          <FormSection title="Delete this message" description="Removes it for good." tone="danger">
            <DeleteControl action={deleteMessage} id={message.id} question="Delete this message for good?" />
          </FormSection>
        </div>
      </div>
    </>
  );
}
