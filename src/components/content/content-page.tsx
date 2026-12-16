import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon, NotePencilIcon } from "@phosphor-icons/react/dist/ssr";
import { PuffText } from "@/components/brand/puff-text";
import { SquiggleRule } from "@/components/motion/squiggle-rule";
import { siteConfig } from "@/config/site";
import { formatPolicyDate } from "@/content/facts";
import type { Block } from "@/content/rich-text";
import { Glass, glassClass } from "@/components/ui/glass";
import { cn } from "@/lib/utils";
import { Prose } from "./prose";

/**
 * The shared layout for the reading pages: about, questions, the condition
 * guide, the privacy policy and the terms.
 *
 *   <ContentPage title="..." lede="..." toc={[...]} related={[...]}>
 *     <ContentSection id="who" title="Who we are" blocks={[...]} />
 *   </ContentPage>
 */

export interface TocEntry {
  /** The id of the section to jump to. */
  id: string;
  title: string;
}

export interface RelatedLink {
  href: string;
  label: string;
  /** One line on what the reader finds there. */
  detail: string;
}

interface ContentPageProps {
  /** The page's one <h1>. */
  title: string;
  lede: ReactNode;
  /** Sections to list under "On this page". Leave out for short pages. */
  toc?: readonly TocEntry[];
  /** Extra lines under the lede, such as the draft note on a policy. */
  meta?: ReactNode;
  /** Decorative artwork shown beside the title on wide screens. */
  art?: ReactNode;
  /** A small decorative sticker stuck to the corner of the title, such as a <CapBadge>. Hidden from screen readers. */
  badge?: ReactNode;
  /** Links to other pages, shown at the foot of the page. */
  related?: readonly RelatedLink[];
  /** The trail back to the home page, shown above the title: pass <Breadcrumbs trail={...} />. */
  breadcrumbs?: ReactNode;
  children: ReactNode;
}

export function ContentPage({ title, lede, toc, meta, art, badge, related, breadcrumbs, children }: ContentPageProps) {
  const hasToc = Boolean(toc && toc.length > 0);

  return (
    <div className="shell pt-10 pb-6 sm:pt-14">
      {breadcrumbs ? <div className="mb-4 sm:mb-6">{breadcrumbs}</div> : null}
      {/* The title sits on a Liquid Glass panel; .glass-stage paints soft colour behind it so the glass reads. */}
      <header
        className={cn(
          "glass-stage",
          art && "grid grid-cols-1 items-center gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_auto]",
        )}
      >
        <Glass variant="panel" className="page-title relative min-w-0 p-5 sm:p-8">
          {/* The sticker sits right after the title, so it reads as stuck onto it. */}
          <div className="flex items-center gap-3 sm:gap-5">
            <PuffText as="h1" text={title} animate className="display-lg min-w-0" />
            {badge ? <div className="page-title-badge shrink-0">{badge}</div> : null}
          </div>
          <SquiggleRule className="page-title-rule mt-4" />
          <p className="lede mt-5">{lede}</p>
          {meta ? <div className="mt-5 flex flex-col items-start gap-3">{meta}</div> : null}
        </Glass>
        {art}
      </header>

      <div
        className={cn(
          "mt-10 grid grid-cols-1 gap-x-12 gap-y-8 sm:mt-12",
          hasToc && "lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-start",
        )}
      >
        {/* First in the page so keyboard and screen reader users meet it before the text; shown on the right on wide screens. */}
        {hasToc && toc ? <OnThisPage entries={toc} className="lg:sticky lg:top-24 lg:order-2" /> : null}
        <div className="flex min-w-0 flex-col gap-12 lg:order-1">{children}</div>
      </div>

      {related && related.length > 0 ? <RelatedPages links={related} /> : null}
    </div>
  );
}

/** "On this page": jump links to each section. */
export function OnThisPage({ entries, className }: { entries: readonly TocEntry[]; className?: string }) {
  return (
    <nav aria-labelledby="on-this-page-heading" className={cn("toc-card p-5", glassClass("panel"), className)}>
      <h2 id="on-this-page-heading" className="display-sm">
        On this page
      </h2>
      <ol className="mt-2 flex flex-col">
        {entries.map((entry) => (
          <li key={entry.id}>
            {/* A plain <a>: these are jumps within the page, not navigation to another one. */}
            <a href={`#${entry.id}`} className="toc-link link inline-flex min-h-11 items-center py-1.5 leading-snug">
              {entry.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

interface ContentSectionProps {
  /** Target for "on this page" links and links from other pages. */
  id: string;
  title: string;
  /** Text from src/content/. Shown first. */
  blocks?: readonly Block[];
  /** Anything richer than text (tables, illustrations). Shown after `blocks`. */
  children?: ReactNode;
  /** Keep text to a comfortable line length. Turn off for sections that hold wide content. */
  measure?: boolean;
  className?: string;
}

/** One titled part of a content page: an <h2> and what belongs under it. */
export function ContentSection({ id, title, blocks, children, measure = true, className }: ContentSectionProps) {
  const headingId = `${id}-heading`;
  return (
    <section id={id} aria-labelledby={headingId} className={cn("scroll-mt-28", measure && "prose-measure", className)}>
      <h2 id={headingId} className="display-md">
        {title}
      </h2>
      <div className="mt-4 flex flex-col gap-4">
        {blocks && blocks.length > 0 ? <Prose blocks={blocks} /> : null}
        {children}
      </div>
    </section>
  );
}

/** Links onward, so no reading page is a dead end. */
export function RelatedPages({ links, heading = "Keep reading" }: { links: readonly RelatedLink[]; heading?: string }) {
  return (
    <nav aria-labelledby="related-pages-heading" className="mt-16">
      <h2 id="related-pages-heading" className="display-md">
        {heading}
      </h2>
      {/* Glass tiles over a warm wash of colour; each lifts and catches the light under the pointer or focus. */}
      <ul className="glass-stage glass-stage-warm mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((item) => (
          <li key={item.href} className={cn("related-tile flex flex-col gap-1 p-5", glassClass("tile"))}>
            {/* The link's ::after covers the whole tile, so the tile is one big target with one accessible name. */}
            <Link
              href={item.href}
              className="display-sm flex items-center justify-between gap-3 after:absolute after:inset-0 after:rounded-[inherit] focus-visible:shadow-none focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-3 focus-visible:after:outline-ink"
            >
              {item.label}
              <ArrowRightIcon
                aria-hidden="true"
                weight="bold"
                className="related-tile-arrow size-5 shrink-0 text-teal-deep"
              />
            </Link>
            <p className="text-[0.95rem] text-ink-soft">{item.detail}</p>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * The lines under the title of /privacy and /terms: when the page last changed
 * and, while `legal.draft` is true in src/config/site.ts, a visible note that
 * it is not final yet.
 */
export function PolicyMeta({ draft = siteConfig.legal.draft, updated = siteConfig.legal.lastUpdated }) {
  return (
    <>
      {draft ? (
        <p role="note" className="flex max-w-[58ch] gap-3 rounded-2xl border-2 border-caramel-deep bg-butter px-4 py-3">
          <NotePencilIcon aria-hidden="true" weight="duotone" className="mt-0.5 size-6 shrink-0 text-caramel-deep" />
          <span>
            <strong>This is a draft.</strong> We are still finalising this page, so details may change. If anything here
            is unclear, email{" "}
            <a className="link [overflow-wrap:anywhere]" href={`mailto:${siteConfig.contact.email}`}>
              {siteConfig.contact.email}
            </a>
            .
          </span>
        </p>
      ) : null}
      <p className="text-[0.95rem] text-ink-soft">
        Last updated <time dateTime={updated}>{formatPolicyDate(updated)}</time>
      </p>
    </>
  );
}

/** The "not affiliated with Pokémon" notice from the config, set apart from the text around it. */
export function TrademarkNotice({ className }: { className?: string }) {
  return (
    <p className={cn("prose-measure border-l-4 border-caramel pl-4 text-[0.95rem] text-ink-soft", className)}>
      {siteConfig.legalNotice}
    </p>
  );
}
