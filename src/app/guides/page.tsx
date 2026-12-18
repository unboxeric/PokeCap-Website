import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import { ContentPage, ContentSection, type RelatedLink } from "@/components/content/content-page";
import { JsonLd } from "@/components/content/json-ld";
import { GUIDES_CRUMB, SellPanel } from "@/components/guides/guide-page";
import { ActionDivider, ShelfArt } from "@/components/motion/action-sticker-art";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { glassClass } from "@/components/ui/glass";
import { siteConfig } from "@/config/site";
import { guideGroups, guidePath, guidesIn, type GuideGroup } from "@/content/guides/registry";
import { publicEnv } from "@/lib/env";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { itemListJsonLd } from "@/lib/seo/structured-data";
import { FULL_WIDTH_PHOTO_SIZES, PagePhoto } from "@/components/guides/figures/guide-photo";

export const metadata = pageMetadata({
  title: "Pokémon card guides for collectors and sellers",
  description: `Plain guides from ${siteConfig.name}: check card condition, find a card's set and number, spot the cards that matter, and store, ship or sell a collection.`,
  path: GUIDES_CRUMB.path,
});

const LEDE =
  "Plain guides for anyone with Pokémon cards and questions: what you have, what state it is in, how to look after it, and what your choices are if you decide to sell.";

/** What each group is for, in one line under its heading. */
const groupIntro: Record<GuideGroup, string> = {
  "before-you-sell": "Start here if a collection has turned up, or you are working out what to do with one.",
  "know-your-cards": "What is printed on a card, what state it is in, and what that tells you.",
  "looking-after-cards": "Keeping cards safe at home, in the post and on the way to a show.",
};

interface HubItem {
  href: string;
  title: string;
  summary: string;
}

/**
 * The condition guide is older than the guides section and keeps its own
 * address (/condition-guide), so it is not in the registry. It is listed here
 * by hand, under "Know your cards".
 */
const CONDITION_GUIDE: HubItem = {
  href: "/condition-guide",
  title: "Pokémon card condition guide",
  summary: "How to check a card's corners, edges and surface, and what the five grades from Near Mint to Damaged mean.",
};

const EXTRA: Partial<Record<GuideGroup, readonly HubItem[]>> = {
  "know-your-cards": [CONDITION_GUIDE],
};

/** The guides of one group, from the registry, followed by any page listed by hand. */
function itemsIn(group: GuideGroup): HubItem[] {
  return [
    ...guidesIn(group).map((entry) => ({
      href: guidePath(entry.slug),
      title: entry.heading,
      summary: entry.summary,
    })),
    ...(EXTRA[group] ?? []),
  ];
}

/** Each shelf gets its own colour tab along the top of its guide cards. */
const groupTab: Record<GuideGroup, string> = {
  "before-you-sell": "bg-caramel",
  "know-your-cards": "bg-lagoon",
  "looking-after-cards": "bg-aqua",
};

const related: readonly RelatedLink[] = [
  { href: "/faq", label: "Questions", detail: "Quick answers about selling, offers and meeting us." },
  { href: "/buy", label: "Where to buy cards", detail: "Buying from us in person, and the other kinds of place." },
  { href: "/schedule", label: "Vending schedule", detail: "The shows where we have a table next." },
];

/**
 * /guides: the list of guides, in the three groups of the registry
 * (src/content/guides/registry.ts). Add a guide there and it appears here.
 */
/** A different wash of colour behind each group of glass tiles. */
const GROUP_STAGES = ["glass-stage", "glass-stage glass-stage-cool", "glass-stage glass-stage-warm"] as const;

export default function GuidesPage() {
  const groups = Object.keys(guideGroups) as GuideGroup[];
  // The same guides, in the same order, as structured data for search engines.
  const listed = groups.flatMap(itemsIn).map((item) => ({ name: item.title, path: item.href }));

  return (
    <ContentPage
      title="Pokémon card guides"
      lede={LEDE}
      related={related}
      breadcrumbs={<Breadcrumbs trail={[GUIDES_CRUMB]} />}
      art={<ShelfArt className="mx-auto w-full max-w-[17rem] lg:w-[19rem] lg:max-w-none" />}
    >
      {groups.map((group, groupIndex) => (
        <ContentSection key={group} id={group} title={guideGroups[group]} measure={false} className="max-w-4xl">
          <p className="prose-measure text-ink-soft">{groupIntro[group]}</p>
          <ul className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${GROUP_STAGES[groupIndex % GROUP_STAGES.length]}`}>
            {itemsIn(group).map((item) => (
              <li key={item.href} className={`flex flex-col gap-1.5 overflow-hidden p-5 pt-7 ${glassClass("tile")}`}>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-2.5 border-b-2 border-pine ${groupTab[group]}`}
                />
                <h3 className="display-sm">
                  {/* The link's ::after covers the whole tile, so the tile is one big target named by the guide's title. */}
                  <Link
                    href={item.href}
                    className="flex items-start justify-between gap-3 after:absolute after:inset-0 after:rounded-[inherit] focus-visible:shadow-none focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-[-7px] focus-visible:after:outline-ink"
                  >
                    {item.title}
                    <ArrowRightIcon aria-hidden="true" weight="bold" className="mt-1 size-5 shrink-0 text-teal-deep" />
                  </Link>
                </h3>
                <p className="text-ink-soft">{item.summary}</p>
              </li>
            ))}
          </ul>
          {groupIndex < groups.length - 1 ? <ActionDivider className="mt-6" /> : null}
        </ContentSection>
      ))}
      {/* No "On this page" column here, so the photo spans the page. It sits low, so it stays lazy. */}
      <PagePhoto page="guides" sizes={FULL_WIDTH_PHOTO_SIZES} />
      <SellPanel />
      <JsonLd data={itemListJsonLd("Pokémon card guides", listed, publicEnv.siteUrl)} />
    </ContentPage>
  );
}
