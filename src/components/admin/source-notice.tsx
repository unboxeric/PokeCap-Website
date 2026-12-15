import Link from "next/link";
import { FlaskIcon, PlugsIcon } from "@phosphor-icons/react/dist/ssr";
import type { DataSource } from "@/lib/admin/types";

/**
 * Says plainly where the rows on a page came from when they are not real:
 * made-up samples in the local preview, or nothing at all because no
 * database is connected. Renders nothing when the data is real.
 */
export function SourceNotice({ source, what }: { source: DataSource; what: string }) {
  if (source === "database") return null;

  if (source === "sample") {
    return (
      <p role="note" className="mb-4 flex gap-2.5 rounded-2xl border-2 border-caramel-deep bg-butter px-3.5 py-2.5 text-[0.95rem]">
        <FlaskIcon aria-hidden="true" weight="fill" className="mt-0.5 size-5 shrink-0 text-caramel-deep" />
        <span>
          <strong>Sample data.</strong> The {what} below are made up for this preview. Nothing here was sent by a real
          person, and changes are not saved.
        </span>
      </p>
    );
  }

  return (
    <p role="note" className="mb-4 flex gap-2.5 rounded-2xl border-2 border-caramel-deep bg-butter px-3.5 py-2.5 text-[0.95rem]">
      <PlugsIcon aria-hidden="true" weight="fill" className="mt-0.5 size-5 shrink-0 text-caramel-deep" />
      <span>
        <strong>The database is not connected yet,</strong> so there are no {what} to show and nothing can be saved.{" "}
        <Link href="/admin/setup" className="link">
          See what is missing on the Setup page
        </Link>
        .
      </span>
    </p>
  );
}
