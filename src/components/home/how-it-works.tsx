import { InView } from "@/components/motion/in-view";
import { SpotlightCard } from "@/components/motion/spotlight-card";
import { ButtonLink } from "@/components/ui/button";
import { sellingSteps } from "@/content/about";
import { BottleCap, type CapTone } from "./bottle-cap";

/** One cap colour per step, in the order of the logo's letters. */
const tones: readonly CapTone[] = ["aqua", "butter", "bluebell", "caramel"];

/**
 * How selling to PokeCap works, as numbered bottle caps on sticker panels.
 * The steps are the short version kept in src/content/about.ts; the full
 * version, with the form, is on /sell. No prices or timings are promised.
 */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className="shell pt-20 sm:pt-28">
      <h2 id="how-heading" className="display-lg">
        How selling works
      </h2>
      <p className="lede mt-4">
        It starts with a short form and ends with your decision. Nothing is agreed until you say yes.
      </p>

      {/* role="list" keeps the list announced as a list in Safari once the default numbers are styled away. */}
      <ol role="list" className="mt-9 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {sellingSteps.map((step, index) => {
          const tone = tones[index % tones.length];
          return (
            // "press" moves and scales only, like a sticker being pressed down.
            <InView as="li" key={step.title} preset="press" delay={index * 0.07}>
              <SpotlightCard className="sticker flex h-full flex-col p-5 sm:p-6">
                <BottleCap tone={tone} cocoa={tone === "caramel"} className="w-14 -rotate-6">
                  <span className="font-display text-[1.35rem] leading-none font-bold text-ink">{index + 1}</span>
                </BottleCap>
                <h3 className="display-sm mt-5">
                  <span className="visually-hidden">Step {index + 1}: </span>
                  {step.title}
                </h3>
                <p className="mt-2 text-ink-soft">{step.body}</p>
              </SpotlightCard>
            </InView>
          );
        })}
      </ol>

      <p className="mt-9">
        <ButtonLink href="/sell" tone="caramel">
          Sell us your cards
        </ButtonLink>
      </p>
    </section>
  );
}
