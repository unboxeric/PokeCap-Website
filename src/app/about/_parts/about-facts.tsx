import { GlobeHemisphereWestIcon, HandCoinsIcon, MapPinIcon, StorefrontIcon } from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { siteConfig } from "@/config/site";
import { facts, joinWithOr } from "@/content/facts";

/**
 * A few plain facts about PokeCap, every one read from src/config/site.ts.
 * A fact the owner has not confirmed yet (a null in the config) is left out.
 */

interface Fact {
  id: string;
  Icon: Icon;
  term: string;
  detail: string;
}

/** "Cash", "e-Transfer", "Trade" -> "cash, e-Transfer or trade": reads as a sentence, keeps e-Transfer's spelling. */
function payoutSentence(methods: readonly string[]): string {
  const lowered = methods.map((method) => (/^[A-Z][a-z]/.test(method) ? method.toLowerCase() : method));
  const sentence = joinWithOr(lowered);
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

function aboutFacts(): Fact[] {
  const list: Fact[] = [
    {
      id: "base",
      Icon: MapPinIcon,
      term: "Based in",
      detail: `${siteConfig.location.city}, ${siteConfig.location.region}. There is no shop to visit.`,
    },
  ];
  if (facts.inPerson) {
    list.push({ id: "in-person", Icon: StorefrontIcon, term: "Meet us", detail: facts.inPerson });
  }
  list.push({
    id: "area",
    Icon: GlobeHemisphereWestIcon,
    term: "Who we deal with",
    detail: `Collectors in ${facts.serviceArea}.`,
  });
  if (facts.payoutMethods) {
    list.push({
      id: "payout",
      Icon: HandCoinsIcon,
      term: "How we pay for cards",
      detail: `${payoutSentence(facts.payoutMethods)}.`,
    });
  }
  return list;
}

export function AboutFacts() {
  return (
    <dl className="sticker sticker-flat grid grid-cols-1 gap-x-8 gap-y-6 bg-butter p-5 sm:grid-cols-2 sm:p-7 xl:grid-cols-4">
      {aboutFacts().map(({ id, Icon: FactIcon, term, detail }) => (
        // A <div> may only hold the <dt> and <dd> inside a <dl>, so the icon sits inside the <dt>.
        <div key={id} className="min-w-0">
          <dt className="flex items-center gap-3 font-display text-lg font-bold">
            <FactIcon aria-hidden="true" weight="duotone" className="size-8 shrink-0 text-teal-deep" />
            {term}
          </dt>
          <dd className="mt-1 pl-11 text-ink-soft">{detail}</dd>
        </div>
      ))}
    </dl>
  );
}
