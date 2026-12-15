import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { JsonLd } from "@/components/content/json-ld";
import { BuyTape } from "@/components/home/buy-tape";
import { ClosingBand } from "@/components/home/closing-band";
import { GoodToKnow } from "@/components/home/good-to-know";
import { Hero } from "@/components/home/hero";
import { nextShowBadge } from "@/components/home/next-show-badge";
import { HowItWorks } from "@/components/home/how-it-works";
import { NextShows } from "@/components/home/next-shows";
import { SocialLinks } from "@/components/home/social-links";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo/structured-data";
import { WhatWeBuy } from "@/components/home/what-we-buy";
import { WhatWeLookAt } from "@/components/home/what-we-look-at";
import { siteConfig } from "@/config/site";
import { showcaseCards } from "@/data/showcase-cards";
import { publicEnv } from "@/lib/env";
import { getSchedule } from "@/lib/schedule/queries";

export const metadata: Metadata = pageMetadata({
  title: "PokeCap: Pokémon card buyer and vendor in Ottawa",
  absoluteTitle: true,
  description: siteConfig.description,
  path: "/",
});

/** The drawn cards in the hero: single cards only, because those carry the holographic foil. */
const heroCards = showcaseCards.filter((card) => card.category === "singles");

/**
 * The home page: what PokeCap does, and the two things a visitor can do next
 * (sell us your cards, or come and find us at a show).
 *
 * The only data it reads is getSchedule(), which is cached and the same for
 * every visitor, so the page is built ahead of time. It refreshes about once
 * an hour and straight after the owner changes the schedule in the admin
 * area. With no database connected the schedule is empty and the page says
 * that no dates have been announced.
 *
 * The structured data (JSON-LD) is built from src/config/site.ts only. Event
 * text comes from the database, so it is shown as plain text and never put
 * into the structured data.
 */
export default async function HomePage() {
  const { today, events } = await getSchedule();

  return (
    <>
      <JsonLd data={organizationJsonLd(publicEnv.siteUrl)} />
      <JsonLd data={websiteJsonLd(publicEnv.siteUrl)} />

      <Hero cards={heroCards} nextShow={nextShowBadge(events, today, siteConfig.formatLocale)} />
      <BuyTape />
      <HowItWorks />
      <NextShows events={events} today={today} />
      <WhatWeBuy />
      <WhatWeLookAt />
      <GoodToKnow />
      <ClosingBand />
      {/* Renders nothing until a profile link is filled in under `social` in src/config/site.ts. */}
      <SocialLinks className="shell pt-14" />
    </>
  );
}
