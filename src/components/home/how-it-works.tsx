import { ScrollTilt } from "@/components/motion/home-scroll";
import { HomeSheen } from "@/components/motion/home-sheen";
import { StickyScenes, type Scene } from "@/components/motion/sticky-scenes";
import { Glass } from "@/components/ui/glass";
import { sellingSteps } from "@/content/about";
import { moreCardExamples } from "@/data/card-examples";
import { BottleCap, type CapTone } from "./bottle-cap";
import { SellingStage } from "./selling-stage";
import pane from "./glass-pane.module.css";

/** One cap colour per step, in the order of the logo's letters. */
const tones: readonly CapTone[] = ["aqua", "butter", "bluebell", "caramel"];

/**
 * The cards in the pinned pile, one per step: the first extra example cards,
 * not the owner's five in the hero's hand just above, so the page does not
 * show the same cards twice in a row (the owner asked for variety). The
 * Instagram panel takes the last extra ones (instagram-panel.tsx).
 */
const stageCards = moreCardExamples.slice(0, sellingSteps.length);

/**
 * How selling to PokeCap works, told as a short scroll story.
 *
 * On a roomy screen with motion welcome, a pile of real card photos stays
 * pinned on the left while the four steps scroll past on the right, and the
 * pile reshuffles for each step (StickyScenes + SellingStage). On phones,
 * short screens, under reduced motion and before JavaScript loads, the same
 * four steps are plain sticker panels in a grid: one column on phones, two
 * on tablets, four on desktop.
 *
 * Each step is a pane of Liquid Glass over the colour drifting behind this
 * chapter. It flies in from the side, tipped in 3D, and settles as it
 * scrolls up the screen (ScrollTilt: transform only, never opacity, so the
 * glass always sees the page behind it). A streak of light crosses each pane
 * as it passes (HomeSheen). Under reduced motion they simply sit in place.
 *
 * The steps are the short version kept in src/content/about.ts; the full
 * version, with the form, is on /sell. No prices or timings are promised.
 */
export function HowItWorks() {
  const scenes: Scene[] = sellingSteps.map((step, index) => {
    const tone = tones[index % tones.length];
    return {
      id: step.title,
      content: (
        // Alternate steps come in from alternate sides, so the column reads as a hand being laid down.
        <ScrollTilt
          from={{
            x: index % 2 === 0 ? 70 : -70,
            y: 50,
            rotateY: index % 2 === 0 ? -18 : 18,
            rotate: index % 2 === 0 ? 3 : -3,
          }}
          className="group-data-[pinned=false]/scenes:h-full"
        >
          <Glass className={`${pane.pane} flex h-full flex-col overflow-clip p-5 sm:p-6`}>
            <HomeSheen />
            <BottleCap tone={tone} cocoa={tone === "caramel"} className="w-14 -rotate-6">
              <span className="font-display text-[1.35rem] leading-none font-bold text-ink">{index + 1}</span>
            </BottleCap>
            <h3 className="display-sm mt-5">
              <span className="visually-hidden">
                Step {index + 1} of {sellingSteps.length}:{" "}
              </span>
              {step.title}
            </h3>
            <p className="mt-2 text-ink">{step.body}</p>
          </Glass>
        </ScrollTilt>
      ),
    };
  });

  return (
    <section aria-labelledby="how-heading" className="shell pt-20 sm:pt-28">
      <h2 id="how-heading" className="display-lg">
        How selling works
      </h2>
      <p className="lede mt-4">
        It starts with a short form and ends with your decision. Nothing is agreed until you say yes.
      </p>

      <StickyScenes
        scenes={scenes}
        stage={<SellingStage cards={stageCards} />}
        // The data-[pinned=false] classes lay the plain panels out as a grid. Pinned, StickyScenes sets its own columns.
        className="group/scenes mt-9 data-[pinned=false]:gap-5 sm:data-[pinned=false]:grid sm:data-[pinned=false]:grid-cols-2 lg:data-[pinned=false]:grid-cols-4"
        // The stage renders nothing when not pinned; hide its empty frame so it takes no grid cell.
        stageClassName="group-data-[pinned=false]/scenes:hidden"
        // Plain layout: each panel fills its grid cell (StickyScenes gives each step a two-column box from 768px).
        stepClassName="group-data-[pinned=false]/scenes:self-stretch md:group-data-[pinned=false]/scenes:col-span-2 group-data-[pinned=true]/scenes:max-w-md"
      />
    </section>
  );
}
