import Image from "next/image";
import { GRADED_PHOTO_SIZES } from "@/components/cards/product-photo";
import { ScrollTilt } from "@/components/motion/home-scroll";
import { MediaImage } from "@/components/motion/media-image";
import { Parallax } from "@/components/motion/parallax";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { pagePhotos, photos } from "@/data/media";
import { gradedPhotos } from "@/data/product-examples";

/** The home page's own photo (pagePhotos.home, used on no other page): Parliament Hill, so the band reads as Ottawa. */
const cityPhoto = photos.find((item) => item.id === pagePhotos.home);

/**
 * One of the owner's own graded cards, the kind of thing people bring to a
 * meetup. It is also on the "What we buy" shelf higher up the page, and is
 * asked for at the same size (GRADED_PHOTO_SIZES) so the browser downloads it once.
 */
const slabPhoto =
  gradedPhotos.find((example) => example.id === "raichu-bulbasaur-deck-japanese-psa-10") ?? gradedPhotos[0];

/**
 * "Local, and in person": two photos layered like stickers on a page, each
 * drifting at its own speed as you scroll (the big one also eases out of a
 * slight zoom), beside a few words about meeting PokeCap. The big photo
 * swings in from a slight 3D angle as it comes up the screen.
 *
 * The big photo is Parliament Hill at twilight (src/data/media.ts, credited
 * on /credits); the small one is a graded card from the owner's own photos.
 * Nothing is written on them or under them (no caption, no tag), so neither
 * reads as PokeCap's table or events; the words sit beside them. Under
 * reduced motion the photos simply sit still. Renders nothing if either
 * photo is missing from its list.
 */
export function NatureBand() {
  if (!cityPhoto || !slabPhoto) return null;

  return (
    <section aria-labelledby="nature-heading" className="shell overflow-x-clip pt-20 sm:pt-28">
      <div className="grid items-center gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="relative">
          {/* Room under the big photo for the small one to hang over its bottom-left corner (left, so it never hides Parliament, which sits on the right of the photo). */}
          <div className="relative pb-[22%] pl-[12%] sm:pb-[16%]">
            <ScrollTilt from={{ y: 60, rotateY: 16, rotate: -2 }}>
              <div className="sticker relative aspect-[4/3] overflow-clip">
                <Parallax cover shift={56} zoom={0.12}>
                  <MediaImage
                    photo={cityPhoto}
                    fill
                    decorative
                    // The parallax box is taller than the frame, so the photo loses a strip at each side:
                    // take it mostly from the left, keeping the Peace Tower (near the right edge) in view.
                    position="80% 50%"
                    sizes="(min-width: 1280px) 600px, (min-width: 1024px) 48vw, 88vw"
                  />
                </Parallax>
              </div>
            </ScrollTilt>

            {/* Drifts the other way, so the two photos seem to sit at different depths. */}
            <Parallax shift={-36} className="absolute bottom-0 left-0 w-[34%]">
              {/* 3:5 is the shape of a graded case, so the card is shown whole. */}
              <div className="sticker relative -rotate-[4deg] overflow-clip bg-cream">
                {/* Drawn the same way as on the shelf (ProductPhoto), so the browser reuses that download. */}
                <Image
                  src={slabPhoto.src}
                  alt=""
                  width={slabPhoto.width}
                  height={slabPhoto.height}
                  sizes={GRADED_PHOTO_SIZES}
                  loading="lazy"
                  className="aspect-[3/5] h-auto w-full object-cover"
                />
              </div>
            </Parallax>
          </div>
        </div>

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
