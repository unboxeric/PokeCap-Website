import { MediaImage } from "@/components/motion/media-image";
import { creditLine } from "@/components/motion/media-source";
import { Parallax } from "@/components/motion/parallax";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { photos, type Photo } from "@/data/media";

/** The two photos we would like here, big one first. Others with these tags stand in if they are ever removed. */
const PREFERRED = ["tall-waterfall", "fern-stream"];
const WANTED_TAGS = ["forest", "waterfall", "lake", "mountain"];

function pickPhotos(): [Photo, Photo] | null {
  const preferred = PREFERRED.map((id) => photos.find((item) => item.id === id));
  const suitable = photos.filter((item) => item.tags.some((tag) => WANTED_TAGS.includes(tag)));
  const big = preferred[0] ?? suitable[0];
  const small = preferred[1] ?? suitable.find((item) => item !== big);
  return big && small ? [big, small] : null;
}

/**
 * "Local, and in person": two scenery photos layered like stickers on a
 * page, each drifting at its own speed as you scroll (the big one also eases
 * out of a slight zoom), beside a few words about meeting PokeCap.
 *
 * The photos are scenery from src/data/media.ts, credited underneath. The
 * words never say they show PokeCap, its table or its events. Under reduced
 * motion the photos simply sit still. Renders nothing if the media list has
 * no suitable photos.
 */
export function NatureBand() {
  const picked = pickPhotos();
  if (!picked) return null;
  const [big, small] = picked;

  return (
    <section aria-labelledby="nature-heading" className="shell overflow-x-clip pt-20 sm:pt-28">
      <div className="grid items-center gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <figure className="relative">
          {/* Room under the big photo for the small one to hang over its corner. */}
          <div className="relative pr-[12%] pb-[22%] sm:pb-[16%]">
            <div className="sticker relative aspect-[4/3] overflow-clip">
              <Parallax cover shift={56} zoom={0.12}>
                <MediaImage
                  photo={big}
                  fill
                  decorative
                  sizes="(min-width: 1280px) 600px, (min-width: 1024px) 48vw, 88vw"
                />
              </Parallax>
            </div>

            {/* Drifts the other way, so the two photos seem to sit at different depths. */}
            <Parallax shift={-36} className="absolute right-0 bottom-0 w-[42%]">
              <div className="sticker relative aspect-[4/5] rotate-[4deg] overflow-clip">
                <MediaImage
                  photo={small}
                  fill
                  decorative
                  sizes="(min-width: 1280px) 260px, (min-width: 1024px) 20vw, 38vw"
                />
              </div>
            </Parallax>
          </div>
          {/* Kept to the left so the small photo, which hangs lower as you scroll, never covers it. */}
          <figcaption className="mt-3 max-w-[56%] text-xs font-semibold text-ink-soft">
            {creditLine(big.credit)}. {creditLine(small.credit)}.
          </figcaption>
        </figure>

        <div>
          <h2 id="nature-heading" className="display-lg">
            Local, and in person
          </h2>
          <p className="lede mt-4">
            We meet people across {siteConfig.inPerson.meetupArea}, at card shows and at meetups we arrange.
          </p>
          {siteConfig.selling.inPerson ? (
            <p className="mt-4 max-w-[48ch] text-ink-soft">Bringing cards to sell? {siteConfig.selling.inPerson}</p>
          ) : null}
          <p className="mt-7">
            <ButtonLink href="/schedule" tone="lagoon">
              Show schedule
            </ButtonLink>
          </p>
        </div>
      </div>
    </section>
  );
}
