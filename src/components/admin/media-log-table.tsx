import Image from "next/image";
import { ArrowSquareOutIcon, CheckCircleIcon, ImageBrokenIcon, WarningIcon } from "@phosphor-icons/react/dist/ssr";
import { formatCount } from "@/lib/admin/format";
import type { MediaEntry } from "@/lib/admin/media-log";
import { DataTable } from "./data-table";
import { StatusBadge } from "./status-badge";

/** "1.4 MB", "820 KB": a file size the owner can read at a glance. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${formatCount(bytes)} bytes`;
  if (bytes < 1024 * 1024) return `${formatCount(Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** A small picture of the entry. Decorative: the row says what it is in words. */
function Thumbnail({ entry }: { entry: MediaEntry }) {
  if (!entry.thumbnail) {
    return (
      <span className="grid size-16 place-items-center rounded-lg border-2 border-dashed border-pine/40 bg-paper">
        <ImageBrokenIcon aria-hidden="true" weight="duotone" className="size-7 text-teal-deep" />
      </span>
    );
  }
  return (
    <Image
      src={entry.thumbnail}
      alt=""
      width={64}
      height={64}
      sizes="64px"
      className="size-16 rounded-lg border-2 border-pine/25 bg-paper object-contain"
    />
  );
}

function Credit({ entry }: { entry: MediaEntry }) {
  return (
    <div className="flex flex-col gap-0.5 text-[0.92rem]">
      <span>
        <span className="visually-hidden">Licence: </span>
        <strong>{entry.licence || "No licence recorded"}</strong>
        {entry.licenceAllowed ? null : <span className="text-berry"> (not allowed)</span>}
      </span>
      <span className="text-ink-soft">
        {entry.author === "Not recorded" ? "Author not recorded" : `By ${entry.author}`}
      </span>
      {entry.sourceUrl ? (
        <a
          href={entry.sourceUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="link inline-flex min-h-11 items-center gap-1"
        >
          Source page
          <span className="visually-hidden"> for {entry.title} (opens in a new tab)</span>
          <ArrowSquareOutIcon aria-hidden="true" weight="bold" className="size-3.5" />
        </a>
      ) : null}
    </div>
  );
}

function Check({ entry }: { entry: MediaEntry }) {
  if (entry.problems.length === 0) {
    return (
      <StatusBadge tone="leaf" icon={CheckCircleIcon} className="whitespace-nowrap">
        All good
      </StatusBadge>
    );
  }
  return (
    <div className="flex flex-col items-start gap-1.5">
      <StatusBadge tone="berry" icon={WarningIcon} className="whitespace-nowrap">
        Needs a look
      </StatusBadge>
      <ul className="list-disc pl-5 text-[0.9rem] leading-snug">
        {entry.problems.map((problem) => (
          <li key={problem} className="[overflow-wrap:anywhere]">
            {problem}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Size({ entry }: { entry: MediaEntry }) {
  const files = entry.files.filter((file) => file.bytes !== null);
  return (
    <div className="flex flex-col gap-0.5 text-[0.92rem]">
      <span>
        {entry.width && entry.height ? `${formatCount(entry.width)} × ${formatCount(entry.height)} px` : "Not recorded"}
      </span>
      {files.length > 0 ? (
        <span className="text-ink-soft">
          {formatBytes(entry.bytes)}
          {entry.files.length > 1 ? `, ${entry.files.length} files` : null}
        </span>
      ) : null}
    </div>
  );
}

function UsedOn({ entry }: { entry: MediaEntry }) {
  if (entry.pages === null) return <span className="text-ink-soft">Not known here</span>;
  if (entry.pages.length === 0) return <span className="text-ink-soft">No page</span>;
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-[0.92rem] leading-snug">
      {entry.pages.map((page) => (
        <li key={page} className="[overflow-wrap:anywhere]">
          {page === "/" ? "Home" : page}
        </li>
      ))}
    </ul>
  );
}

/** One kind of media (nature photos, clips, card photos...) as a table. */
export function MediaLogTable({ caption, entries }: { caption: string; entries: readonly MediaEntry[] }) {
  return (
    <DataTable<MediaEntry>
      caption={caption}
      captionHidden
      minWidth="min-w-[54rem]"
      rows={entries}
      rowKey={(entry) => entry.key}
      columns={[
        { key: "picture", header: "Picture", className: "w-[5rem]", cell: (entry) => <Thumbnail entry={entry} /> },
        {
          key: "title",
          header: "Title",
          rowHeader: true,
          className: "min-w-[10rem]",
          cell: (entry) => (
            <span className="flex flex-col gap-0.5">
              <span>{entry.title}</span>
              <span className="text-[0.88rem] font-normal text-ink-soft">
                {entry.kindLabel}, id <code>{entry.id}</code>
              </span>
            </span>
          ),
        },
        { key: "size", header: "Size", className: "whitespace-nowrap", cell: (entry) => <Size entry={entry} /> },
        {
          key: "credit",
          header: "Licence and credit",
          className: "min-w-[10rem]",
          cell: (entry) => <Credit entry={entry} />,
        },
        { key: "used", header: "Used on", className: "min-w-[12rem]", cell: (entry) => <UsedOn entry={entry} /> },
        { key: "check", header: "Check", className: "min-w-[9rem]", cell: (entry) => <Check entry={entry} /> },
      ]}
    />
  );
}
