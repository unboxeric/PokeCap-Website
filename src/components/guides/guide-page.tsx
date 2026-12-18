/*
 * GuidePage: the shared frame of every guide under /guides, so they all look
 * and behave the same. It reads the guide's title, description and dates from
 * the registry (src/content/guides/registry.ts) and adds, around your sections:
 *
 *   - the breadcrumb trail (Home > Guides > this guide) and its structured data
 *   - the page's one <h1> (the registry's `heading`) and your lede
 *   - "Last updated <date>" from the registry's `updated`
 *   - Article structured data with the same dates
 *   - "On this page" (when you pass `toc`)
 *   - the closing "Sell us your cards" panel
 *   - "Keep reading" tiles
 *
 * A guide's page file is then short:
 *
 *   import { GuidePage, GuideSections, guideMetadata, guideLinks, tocOf } from "@/components/guides/guide-page";
 *   import { lede, sections } from "@/content/guides/graded-pokemon-cards";
 *
 *   const SLUG = "graded-pokemon-cards";
 *   export const metadata = guideMetadata(SLUG);
 *
 *   export default function Page() {
 *     return (
 *       <GuidePage slug={SLUG} lede={lede} toc={tocOf(sections)} related={guideLinks("identify-a-pokemon-card")}>
 *         <GuideSections sections={sections} />
 *       </GuidePage>
 *     );
 *   }
 *
 * Props of <GuidePage>
 *   slug      (required) the guide's slug in the registry. An unknown slug throws, so a typo fails early.
 *   lede      (required) the opening sentence or two under the title. A string or JSX.
 *   children  (required) the guide's sections: <ContentSection> elements, or <GuideSections sections={...} />.
 *   toc       sections to list under "On this page": [{ id, title }]. Use tocOf(sections). Leave out for a short guide.
 *   related   "Keep reading" tiles: [{ href, label, detail }]. Use guideLinks("slug", ...) for other guides and
 *             add any other page by hand. Left out, it shows the other guides in the same group.
 *   crumb     a shorter name for the last breadcrumb. Defaults to the registry's `heading`.
 *   art       decoration beside the title on wide screens (for example a CardArt). Mark it aria-hidden.
 *   sell      wording for the closing panel: { heading?, body?, id? }. `body` is a string or your own paragraphs;
 *             `id` (default "sell-panel") lets "On this page" link to it: toc={[...tocOf(sections), { id, title }]}.
 *             Pass false to leave the panel out (only when the guide already ends with its own way to /sell).
 *
 * Also exported from this file
 *   guideMetadata(slug)      the page's `metadata`, built with pageMetadata() from the registry entry.
 *   guideLinks(...slugs)     "Keep reading" tiles for other guides, from their registry title and summary.
 *   tocOf(sections)          [{ id, title }] for the "On this page" list.
 *   <GuideSections>          renders [{ id, title, blocks }] from a content file, one <ContentSection> each.
 *                            `after={{ "section-id": <SomethingRicher /> }}` puts a table or picture under a section's text.
 *   <SellPanel>              the closing panel on its own, for pages that are not guides.
 *   <GuideTable>             a small comparison table (see guide-table.tsx); re-exported here for convenience.
 */
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BookOpenTextIcon } from "@phosphor-icons/react/dist/ssr";
import { CapBadge } from "@/components/motion/cap-badge";
import { ContentPage, ContentSection, type RelatedLink, type TocEntry } from "@/components/content/content-page";
import { JsonLd } from "@/components/content/json-ld";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { formatPolicyDate } from "@/content/facts";
import { guide, guidePath, guidesIn } from "@/content/guides/registry";
import type { ContentSection as SectionData } from "@/content/rich-text";
import { publicEnv } from "@/lib/env";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { articleJsonLd } from "@/lib/seo/structured-data";
import { SellPanel, type SellPanelProps } from "./sell-panel";

export { GuideTable, type GuideTableData } from "./guide-table";
export { SellPanel } from "./sell-panel";

/** The guides hub: the middle step of every guide's breadcrumb trail. */
export const GUIDES_CRUMB = { label: "Guides", path: "/guides" } as const;

/** A guide's `metadata` export, straight from its registry entry. */
export function guideMetadata(slug: string): Metadata {
  const entry = guide(slug);
  return pageMetadata({
    title: entry.title,
    description: entry.description,
    path: guidePath(slug),
    type: "article",
    published: entry.published,
    updated: entry.updated,
  });
}

/** "Keep reading" tiles for the named guides, in the order given. */
export function guideLinks(...slugs: string[]): RelatedLink[] {
  return slugs.map((slug) => {
    const entry = guide(slug);
    return { href: guidePath(slug), label: entry.heading, detail: entry.summary };
  });
}

/** The "On this page" entries for a list of sections. */
export function tocOf(sections: readonly Pick<SectionData, "id" | "title">[]): TocEntry[] {
  return sections.map(({ id, title }) => ({ id, title }));
}

interface GuideSectionsProps {
  /** Sections from a content file: [{ id, title, blocks }]. */
  sections: readonly SectionData[];
  /** Something richer than text (a table, a picture) to show under a section's text, keyed by section id. */
  after?: Readonly<Record<string, ReactNode>>;
}

/** The sections of a guide, one <h2> each, in the order given. */
export function GuideSections({ sections, after }: GuideSectionsProps) {
  return (
    <>
      {sections.map((section) => (
        <ContentSection key={section.id} id={section.id} title={section.title} blocks={section.blocks}>
          {after?.[section.id]}
        </ContentSection>
      ))}
    </>
  );
}

export interface GuidePageProps {
  /** The guide's slug in src/content/guides/registry.ts. */
  slug: string;
  /** The opening sentence or two under the title. */
  lede: ReactNode;
  /** Sections to list under "On this page". */
  toc?: readonly TocEntry[];
  /** "Keep reading" tiles. Defaults to the other guides in the same group. */
  related?: readonly RelatedLink[];
  /** A shorter name for the last breadcrumb. Defaults to the guide's heading. */
  crumb?: string;
  /** Decoration beside the title on wide screens. */
  art?: ReactNode;
  /** Wording for the closing "Sell us your cards" panel, or false to leave it out. */
  sell?: false | Pick<SellPanelProps, "heading" | "body" | "id">;
  children: ReactNode;
}

export function GuidePage({ slug, lede, toc, related, crumb, art, sell, children }: GuidePageProps) {
  const entry = guide(slug);
  const path = guidePath(slug);
  const keepReading =
    related ??
    guideLinks(
      ...guidesIn(entry.group)
        .filter((other) => other.slug !== slug)
        .slice(0, 3)
        .map((other) => other.slug),
    );

  return (
    <>
      <ContentPage
        title={entry.heading}
        badge={
          <CapBadge tone="bluebell" tilt={-8}>
            <BookOpenTextIcon weight="duotone" />
          </CapBadge>
        }
        lede={lede}
        toc={toc}
        art={art}
        related={keepReading}
        breadcrumbs={<Breadcrumbs trail={[GUIDES_CRUMB, { label: crumb ?? entry.heading, path }]} />}
        meta={
          <p className="text-[0.95rem] text-ink-soft">
            Last updated <time dateTime={entry.updated}>{formatPolicyDate(entry.updated)}</time>
          </p>
        }
      >
        {children}
        {sell === false ? null : <SellPanel {...sell} />}
      </ContentPage>
      {/* The same title, description and dates a visitor sees on the page. */}
      <JsonLd
        data={articleJsonLd(
          {
            headline: entry.heading,
            description: entry.description,
            path,
            published: entry.published,
            updated: entry.updated,
          },
          publicEnv.siteUrl,
        )}
      />
    </>
  );
}
