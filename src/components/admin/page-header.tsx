import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";

interface PageHeaderProps {
  /** The page's one <h1>. */
  title: string;
  /** A sentence under the title saying what the page is for. */
  description?: ReactNode;
  /** A link back up to the list this page belongs to. */
  back?: { href: string; label: string };
  /** Buttons and links shown beside the title. */
  actions?: ReactNode;
}

/** The top of every admin page: where you are, what it is for, and the main things you can do. */
export function PageHeader({ title, description, back, actions }: PageHeaderProps) {
  return (
    <header className="mb-6">
      {back ? (
        <Link href={back.href} className="link mb-1 inline-flex min-h-11 items-center gap-1.5 text-[0.95rem]">
          <ArrowLeftIcon aria-hidden="true" weight="bold" className="size-4" />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="display-md [overflow-wrap:anywhere]">{title}</h1>
          {/* Full ink, not ink-soft: the header sits straight on the admin area's colour wash (see AdminShell). */}
          {description ? <p className="mt-2 max-w-[62ch] text-ink">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2.5">{actions}</div> : null}
      </div>
    </header>
  );
}
