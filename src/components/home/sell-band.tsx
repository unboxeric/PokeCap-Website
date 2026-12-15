import { CardsThreeIcon, MedalIcon, PackageIcon, SquaresFourIcon } from "@phosphor-icons/react/dist/ssr";
import { ButtonLink } from "@/components/ui/button";
import styles from "./sell-band.module.css";

/** The same four groups the /sell page lists under "What we buy". */
const buying = [
  { Icon: CardsThreeIcon, label: "Single cards" },
  { Icon: PackageIcon, label: "Sealed product" },
  { Icon: MedalIcon, label: "Graded slabs" },
  { Icon: SquaresFourIcon, label: "Whole collections" },
] as const;

/**
 * A short pitch for selling cards to PokeCap, shaped like a booster pack.
 * It makes no promises about prices or timing: see the note on /sell.
 */
export function SellBand() {
  return (
    <section aria-labelledby="sell-heading" className="shell pt-20 sm:pt-28">
      <div className={styles.pack}>
        <div className={styles.wrapper}>
          <div aria-hidden="true" className={styles.seal} />
          <div className="grid flex-1 items-center gap-x-12 gap-y-8 px-6 py-8 sm:px-9 md:py-11 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:px-12">
            <div>
              <h2 id="sell-heading" className="display-lg">
                Got cards to sell?
              </h2>
              <p className="text-ink mt-4 max-w-[52ch] text-[1.1rem] leading-relaxed">
                Clearing out a binder, or parting with one special card? Tell us what you have. If it is a fit for the
                shop, we email you an offer and you decide what happens next.
              </p>
              <ButtonLink href="/sell" tone="paper" size="lg" className="mt-7">
                Sell your cards
              </ButtonLink>
            </div>

            <div>
              <h3 className="display-sm">What we buy</h3>
              <ul className="mt-4 grid grid-cols-1 gap-3 min-[26rem]:grid-cols-2">
                {buying.map(({ Icon, label }) => (
                  <li
                    key={label}
                    className="bg-paper border-cocoa flex items-center gap-2.5 rounded-2xl border-2 px-3 py-2.5 leading-snug font-bold"
                  >
                    <Icon aria-hidden="true" weight="duotone" className="text-teal-deep size-6 shrink-0" />
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div aria-hidden="true" className={styles.seal} />
        </div>
      </div>
    </section>
  );
}
