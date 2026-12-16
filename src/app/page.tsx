import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { JsonLd } from "@/components/content/json-ld";
import { BuyTape } from "@/components/home/buy-tape";
import { BuyingAndGuides } from "@/components/home/buying-and-guides";
import { Chapter } from "@/components/home/chapter";
import { CardsWeLove } from "@/components/home/cards-we-love";
import { ClosingBand } from "@/components/home/closing-band";
import { CreamSheet } from "@/components/home/cream-sheet";
import { GoodToKnow } from "@/components/home/good-to-know";
import { Hero } from "@/components/home/hero";
import { nextShowBadge } from "@/components/home/next-show-badge";
import { HowItWorks } from "@/components/home/how-it-works";
import { InstagramPanel } from "@/components/home/instagram-panel";
import { NatureBand } from "@/components/home/nature-band";
import { NextShows } from "@/components/home/next-shows";
import { PayBand } from "@/components/home/pay-band";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo/structured-data";
import { WhatWeBuy } from "@/components/home/what-we-buy";
import { WhatWeLookAt } from "@/components/home/what-we-look-at";
import { siteConfig } from "@/config/site";
import { cardExamples } from "@/data/card-examples";
import { publicEnv } from "@/lib/env";
import { getSchedule } from "@/lib/schedule/queries";

export const metadata: Metadata = pageMetadata({
  title: "PokeCap: Pokémon card buyer and vendor in Ottawa",
  absoluteTitle: true,
  description: siteConfig.description,
  path: "/",
});

/**
 * The home page: what PokeCap does, and the two things a visitor can do next
 * (sell us your cards, or come and find us at a show).
 *
 * The order: the hero with the real card photos and the "we buy" tape, how
 * selling works (a pinned scroll story on roomy screens), the cards we love
 * to see, the "we pay by" band (glass over sliding card photos), where to
 * find us next, what we buy and what we look at (on a cream sheet), meeting
 * in person, buying from us in person and three guides, a few plain facts,
 * the closing band, and an invitation to follow us on Instagram.
 *
 * Each Chapter has its own soft colour drifting behind it (only while it is on
 * screen), and most pieces move with the scroll: transform only, worked out
 * from where they sit on the screen, and still under reduced motion. The
 * hero's cards dealing in stays the page's one orchestrated moment.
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

      <Chapter tone="dawn">
        <Hero cards={cardExamples} nextShow={nextShowBadge(events, today, siteConfig.formatLocale)} />
        <BuyTape />
      </Chapter>
      <Chapter tone="mint">
        <HowItWorks />
      </Chapter>
      <Chapter tone="bluebell">
        <CardsWeLove />
      </Chapter>
      {/* The cards sliding behind the glass already move, so this colour stays still. */}
      <Chapter tone="lagoon" still className="mt-12 sm:mt-16">
        <PayBand />
      </Chapter>
      <Chapter tone="butter" className="pb-4">
        <NextShows events={events} today={today} />
      </Chapter>
      {/* One cream chapter about your cards: what we buy, and what we look at. */}
      <CreamSheet>
        <WhatWeBuy />
        <WhatWeLookAt />
      </CreamSheet>
      <Chapter tone="mint">
        <NatureBand />
      </Chapter>
      <Chapter tone="bluebell">
        <BuyingAndGuides />
      </Chapter>
      <Chapter tone="butter">
        <GoodToKnow />
        <ClosingBand />
        {/* Our Instagram on a glass panel; hidden if the link under `social` in src/config/site.ts is empty. */}
        <InstagramPanel className="pt-24 sm:pt-32" />
      </Chapter>
    </>
  );
}
