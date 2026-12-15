import type { ReactNode } from "react";
import type { Icon } from "@phosphor-icons/react";
import { TrayIcon } from "@phosphor-icons/react/dist/ssr";

interface EmptyStateProps {
  title: string;
  children?: ReactNode;
  /** Decorative icon. Defaults to an empty tray. */
  icon?: Icon;
  /** A button or link for the obvious next step. */
  action?: ReactNode;
}

/** Shown where a list or a table would be when there is nothing in it. */
export function EmptyState({ title, children, icon: EmptyIcon = TrayIcon, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-[1.125rem] border-2 border-dashed border-pine/40 bg-paper/70 px-5 py-9 text-center">
      <EmptyIcon aria-hidden="true" weight="duotone" className="size-10 text-teal-deep" />
      <p className="mt-3 font-display text-[1.12rem] font-semibold">{title}</p>
      {children ? <div className="mt-1 max-w-[52ch] text-[0.97rem] text-ink-soft">{children}</div> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
