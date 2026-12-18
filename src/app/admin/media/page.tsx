import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckCircleIcon, WarningIcon } from "@phosphor-icons/react/dist/ssr";
import { AdminLoading } from "@/components/admin/admin-shell";
import { EmptyState } from "@/components/admin/empty-state";
import { MediaLogTable, formatBytes } from "@/components/admin/media-log-table";
import { PageHeader } from "@/components/admin/page-header";
import { formatCount } from "@/lib/admin/format";
import { adminPage } from "@/lib/admin/guard";
import { getMediaLog, KIND_LABELS, type MediaKind, type MediaLog } from "@/lib/admin/media-log";

export const metadata: Metadata = { title: "Media" };

/** The order and headings of the sections on the page. */
const SECTIONS: readonly { kind: MediaKind; heading: string; about: string }[] = [
  {
    kind: "photo",
    heading: "Nature photos",
    about: "Scenery from src/data/media.ts. Allowed: public domain, CC0, or your own.",
  },
  {
    kind: "video",
    heading: "Video clips",
    about: "Short clips from src/data/media.ts, each with a still poster. Allowed: public domain, CC0, or your own.",
  },
  {
    kind: "card",
    heading: "Card photos",
    about:
      "The real cards from src/data/card-examples.ts and the card photos in src/data/showcase-cards.ts, shown as examples of what you like to buy. The artwork belongs to the card's makers; these are the one piece of official Pokémon material the site shows.",
  },
  {
    kind: "product",
    heading: "Product photos",
    about:
      "Sealed product and graded slab photos from src/data/product-examples.ts, all supplied by PokeCap, so no source link is needed. A Wikimedia Commons photo added there (public domain, CC0, CC BY or CC BY-SA) is listed with its credit.",
  },
];

/**
 * /admin/media: every picture and clip the public site can show, where each
 * one came from, and a check that its licence is allowed and its files are
 * there. Read-only: there is nothing to change on this page.
 */
export default function MediaPage() {
  return (
    <>
      <PageHeader
        title="Media"
        description="Every photo, clip and card picture on the site, with who made it, its licence and the pages that use it. Anything with a missing file or a licence the site does not allow is flagged."
      />
      <Suspense fallback={<AdminLoading label="Checking the media files" />}>
        <MediaLogView />
      </Suspense>
    </>
  );
}

function plural(value: number, one: string, many: string): string {
  return `${formatCount(value)} ${value === 1 ? one : many}`;
}

/** The kinds of problem found, in words, leaving out any that did not happen. */
function flaggedSummary(totals: MediaLog["totals"]): string {
  const parts = [
    totals.missingFiles > 0 ? plural(totals.missingFiles, "missing file", "missing files") : null,
    totals.badLicences > 0 ? `${plural(totals.badLicences, "licence", "licences")} the site does not allow` : null,
    totals.badSourceLinks > 0
      ? plural(totals.badSourceLinks, "missing or unsafe source link", "missing or unsafe source links")
      : null,
  ].filter((part): part is string => part !== null);
  return parts.join(", ");
}

function Totals({ log }: { log: MediaLog }) {
  const { totals } = log;
  const parts = SECTIONS.filter(({ kind }) => totals.byKind[kind] > 0).map(
    ({ kind }) =>
      `${formatCount(totals.byKind[kind])} ${KIND_LABELS[kind].toLowerCase()}${totals.byKind[kind] === 1 ? "" : "s"}`,
  );
  const fine = totals.flagged === 0;

  return (
    <section aria-labelledby="media-totals" className="flex flex-col gap-3">
      <h2 id="media-totals" className="visually-hidden">
        Totals
      </h2>
      <p className="max-w-[70ch]">
        <strong>{plural(totals.entries, "item", "items")}</strong>
        {parts.length > 0 ? ` (${parts.join(", ")})` : null}, using {plural(totals.files, "file", "files")}
        {log.filesChecked ? `, ${formatBytes(totals.bytes)} in all` : null}.
        {log.drawnCount > 0
          ? ` ${plural(log.drawnCount, "sealed product or graded case is", "sealed products and graded cases are")} drawn in code, so ${log.drawnCount === 1 ? "it has" : "they have"} no file to list.`
          : null}
      </p>
      <p
        className={`flex max-w-[70ch] gap-3 rounded-2xl border-2 px-4 py-3 ${fine ? "border-leaf bg-leaf-soft" : "border-berry bg-berry-soft"}`}
      >
        {fine ? (
          <CheckCircleIcon aria-hidden="true" weight="fill" className="mt-0.5 size-6 shrink-0 text-leaf" />
        ) : (
          <WarningIcon aria-hidden="true" weight="fill" className="mt-0.5 size-6 shrink-0 text-berry" />
        )}
        <span>
          {fine ? (
            <>
              <strong>Nothing needs a look.</strong> Every licence is allowed
              {log.filesChecked ? " and every file is there." : "."}
            </>
          ) : (
            <>
              <strong>{plural(totals.flagged, "item needs", "items need")} a look:</strong> {flaggedSummary(totals)}.
              The reasons are in the Check column below.
            </>
          )}
        </span>
      </p>
      {log.filesChecked ? null : (
        <p role="note" className="max-w-[70ch] text-[0.95rem] text-ink">
          The list of files saved with the site (src/data/media-manifest.json) could not be read, so files were not
          checked. It is made again on every build; to make it by hand, run <code>node scripts/media/manifest.mjs</code>
          .
        </p>
      )}
      {log.manifestOutOfDate ? (
        <p role="note" className="max-w-[70ch] text-[0.95rem] text-ink">
          The files on this computer no longer match the saved list (src/data/media-manifest.json), so they were checked
          directly. Run <code>node scripts/media/manifest.mjs</code> to update the list before you commit; the live site
          makes its own copy when it is built.
        </p>
      ) : null}
    </section>
  );
}

async function MediaLogView() {
  const admin = await adminPage("/admin/media");
  const log = await getMediaLog(admin);

  if (log.entries.length === 0) {
    return <EmptyState title="No media listed">The media lists in src/data/ are empty.</EmptyState>;
  }

  return (
    <div className="flex flex-col gap-8">
      <Totals log={log} />

      {SECTIONS.map(({ kind, heading, about }) => {
        const entries = log.entries.filter((entry) => entry.kind === kind);
        if (entries.length === 0) return null;
        return (
          <section key={kind} aria-labelledby={`media-${kind}`}>
            <h2 id={`media-${kind}`} className="font-display text-[1.12rem] leading-tight font-semibold">
              {heading} ({formatCount(entries.length)})
            </h2>
            <p className="mt-1 mb-3 max-w-[70ch] text-[0.95rem] text-ink">{about}</p>
            <MediaLogTable caption={heading} entries={entries} />
          </section>
        );
      })}

      <section aria-labelledby="media-notes" className="flex max-w-[70ch] flex-col gap-2 text-[0.95rem]">
        <h2 id="media-notes" className="font-display text-[1.12rem] leading-tight font-semibold">
          About this list
        </h2>
        <p>
          {log.usageSource === "map"
            ? "“Used on” comes from the page list in src/data/media.ts (for the photos and clips it names), added to what the code shows: pages that show a whole list, and pages that name the item by its id or file."
            : log.usageSource === "code"
              ? "“Used on” is worked out from the code: pages that show a whole list, and pages that name the item by its id or file. A page that picks pictures some other way may be missed."
              : "Which pages use each item could not be worked out on this server."}
        </p>
        {log.checkedFrom === "manifest" ? (
          <p>
            Files and pages are checked against src/data/media-manifest.json, which is made from the public folder and
            the code each time the site is built.
          </p>
        ) : null}
        {log.unlisted === null ? null : log.unlisted.length === 0 ? (
          <p>Every file in the media folders of public/ is listed above.</p>
        ) : (
          <>
            <p>
              {plural(log.unlisted.length, "file sits", "files sit")} in the media folders of public/ without an entry
              in src/data/, so the site does not show {log.unlisted.length === 1 ? "it" : "them"}:
            </p>
            <ul className="list-disc pl-5">
              {log.unlisted.map((file) => (
                <li key={file} className="[overflow-wrap:anywhere]">
                  <code>public{file}</code>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
