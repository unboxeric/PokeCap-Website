import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { JsonLd } from "@/components/content/json-ld";
import { BuyTape } from "@/components/home/buy-tape";
import { BuyingAndGuides } from "@/components/home/buying-and-guides";
import { CardsWeLove } from "@/components/home/cards-we-love";
import { ClosingBand } from "@/components/home/closing-band";
import { CreamSheet } from "@/components/home/cream-sheet";
import { GoodToKnow } from "@/components/home/good-to-know";
import { Hero } from "@/components/home/hero";
import { nextShowBadge } from "@/components/home/next-show-badge";
import { HowItWorks } from "@/components/home/how-it-works";
import { NatureBand } from "@/components/home/nature-band";
import { NextShows } from "@/components/home/next-shows";
import { PayBand } from "@/components/home/pay-band";
import { SocialLinks } from "@/components/home/social-links";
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
 * The order: the hero with the real card photos, how selling works (a pinned
 * scroll story on roomy screens), the cards we love to see, a full-width
 * video band about how we pay, where to find us next, what we buy and what
 * we look at (on a cream sheet), two layered nature photos about meeting in
 * person, buying from us in person and three guides, a few plain facts, and
 * the closing band.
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

      <Hero cards={cardExamples} nextShow={nextShowBadge(events, today, siteConfig.formatLocale)} />
      <BuyTape />
      <HowItWorks />
      <CardsWeLove />
      <PayBand />
      <NextShows events={events} today={today} />
      {/* One cream chapter about your cards: what we buy, and what we look at. */}
      <CreamSheet>
        <WhatWeBuy />
        <WhatWeLookAt />
      </CreamSheet>
      <NatureBand />
      <BuyingAndGuides />
      <GoodToKnow />
      <ClosingBand />
      {/* Renders nothing until a profile link is filled in under `social` in src/config/site.ts. */}
      <SocialLinks className="shell pt-14" />
    </>
  );
}
