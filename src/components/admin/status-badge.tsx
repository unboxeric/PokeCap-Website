import type { Icon } from "@phosphor-icons/react";
import {
  ArchiveIcon,
  CheckCircleIcon,
  CircleDashedIcon,
  EnvelopeOpenIcon,
  EyeIcon,
  HandshakeIcon,
  MagnifyingGlassIcon,
  PaperPlaneTiltIcon,
  PencilSimpleIcon,
  SparkleIcon,
  XCircleIcon,
} from "@phosphor-icons/react/dist/ssr";
import { Chip } from "@/components/ui/chip";
import {
  MESSAGE_STATUS_INFO,
  SUBMISSION_STATUS_INFO,
  isMessageStatus,
  isSubmissionStatus,
  type BadgeTone,
  type MessageStatus,
  type SubmissionStatus,
} from "@/lib/admin/statuses";
import { cn } from "@/lib/utils";

/**
 * A small label for the state something is in. The words carry the meaning;
 * the colour and the icon only back them up, so nothing here depends on
 * telling colours apart.
 */
export function StatusBadge({
  tone,
  icon: BadgeIcon,
  className,
  children,
}: {
  tone: BadgeTone;
  icon?: Icon;
  className?: string;
  children: string;
}) {
  return (
    <Chip tone={tone} className={cn("text-ink", className)}>
      {BadgeIcon ? <BadgeIcon aria-hidden="true" weight="bold" className="size-3.5 shrink-0" /> : null}
      {children}
    </Chip>
  );
}

const SUBMISSION_ICONS: Record<SubmissionStatus, Icon> = {
  new: SparkleIcon,
  reviewing: MagnifyingGlassIcon,
  offer_sent: PaperPlaneTiltIcon,
  accepted: HandshakeIcon,
  declined: XCircleIcon,
  completed: CheckCircleIcon,
};

/** The step a sell request is at. An unknown value is shown as it is stored. */
export function SubmissionStatusBadge({ status }: { status: string }) {
  if (!isSubmissionStatus(status)) return <StatusBadge tone="paper">{status}</StatusBadge>;
  const info = SUBMISSION_STATUS_INFO[status];
  return (
    <StatusBadge tone={info.tone} icon={SUBMISSION_ICONS[status]}>
      {info.label}
    </StatusBadge>
  );
}

const MESSAGE_ICONS: Record<MessageStatus, Icon> = {
  new: SparkleIcon,
  read: EnvelopeOpenIcon,
  archived: ArchiveIcon,
};

export function MessageStatusBadge({ status }: { status: string }) {
  if (!isMessageStatus(status)) return <StatusBadge tone="paper">{status}</StatusBadge>;
  const info = MESSAGE_STATUS_INFO[status];
  return (
    <StatusBadge tone={info.tone} icon={MESSAGE_ICONS[status]}>
      {info.label}
    </StatusBadge>
  );
}

/** Whether a schedule entry is on the website. `ended` marks a published entry whose date has passed. */
export function PublishedBadge({ published, ended = false }: { published: boolean; ended?: boolean }) {
  if (!published) {
    return (
      <StatusBadge tone="paper" icon={PencilSimpleIcon}>
        Draft
      </StatusBadge>
    );
  }
  if (ended) {
    return (
      <StatusBadge tone="aqua" icon={CircleDashedIcon}>
        Published, ended
      </StatusBadge>
    );
  }
  return (
    <StatusBadge tone="leaf" icon={EyeIcon}>
      Published
    </StatusBadge>
  );
}
