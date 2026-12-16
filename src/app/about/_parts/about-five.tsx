import { HeartIcon, LeafIcon, LightningIcon, StarIcon, DropIcon } from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { CapBadge, type CapBadgeTone } from "@/components/motion/cap-badge";
import { teamSize } from "@/content/about";

/**
 * "The five of us", drawn as five bottle caps standing together, each with its
 * own colour and little symbol. Abstract on purpose: no faces, no names (the
 * owner can add first names later; see the TODO in src/content/about.ts).
 *
 * The caps are decoration; the sentence under them says the same thing in words.
 */

const caps: readonly { tone: CapBadgeTone; Icon: Icon; tilt: number; lift: string }[] = [
  { tone: "aqua", Icon: DropIcon, tilt: -10, lift: "sm:translate-y-3" },
  { tone: "caramel", Icon: StarIcon, tilt: 6, lift: "sm:-translate-y-2" },
  { tone: "butter", Icon: LightningIcon, tilt: -4, lift: "sm:translate-y-1" },
  { tone: "leaf", Icon: LeafIcon, tilt: 9, lift: "sm:-translate-y-3" },
  { tone: "bluebell", Icon: HeartIcon, tilt: -7, lift: "sm:translate-y-2" },
];

export function AboutFive() {
  return (
    <figure className="sticker sticker-flat group flex flex-col items-center gap-5 bg-foam px-4 py-8 sm:px-8 sm:py-10">
      {/* One row: medium caps overlapping a little on phones, large ones from tablet width up. */}
      <ul aria-hidden="true" className="flex justify-center [&>li+li]:-ml-3">
        {caps.slice(0, teamSize).map(({ tone, Icon: CapIcon, tilt, lift }) => (
          <li key={tone} className={lift}>
            <CapBadge tone={tone} size="md" tilt={tilt} className="sm:hidden">
              <CapIcon weight="duotone" />
            </CapBadge>
            <CapBadge tone={tone} size="lg" tilt={tilt} className="hidden sm:inline-grid">
              <CapIcon weight="duotone" />
            </CapBadge>
          </li>
        ))}
      </ul>
      <figcaption className="text-center">
        <span className="block font-display text-2xl font-bold">Five friends, one table</span>
        <span className="mt-1 block text-ink-soft">That is all of PokeCap: the five of us.</span>
      </figcaption>
    </figure>
  );
}
