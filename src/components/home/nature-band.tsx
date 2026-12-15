import { PhotoBand } from "@/components/motion/photo-band";
import { ButtonLink } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { photos, videos } from "@/data/media";

/** Scenery that suits a calm break in the page, best first. */
const WANTED_TAGS = ["lake", "forest", "waterfall", "mountain", "sky", "ocean", "beach", "island"];

function suits(tags: readonly string[]) {
  return tags.some((tag) => WANTED_TAGS.includes(tag));
}

/**
 * An optional band of nature scenery between sections. It picks the first
 * suitable clip from the media list (src/data/media.ts), or else the first
 * suitable photo, and renders NOTHING while the list has none, so it turns
 * up by itself once media is added. The footage is scenery only: the words
 * never claim it shows PokeCap, its table or its events.
 */
export function NatureBand() {
  const clip = videos.find((item) => suits(item.tags));
  const still = clip ? undefined : photos.find((item) => suits(item.tags));
  if (!clip && !still) return null;

  const panel = (
    <>
      <h2 id="nature-heading" className="display-md">
        Local, and in person
      </h2>
      <p className="mt-2 max-w-[44ch] text-ink-soft">
        We meet people across {siteConfig.inPerson.meetupArea}, at card shows and at meetups we arrange.
      </p>
      <p className="mt-5">
        <ButtonLink href="/schedule" tone="lagoon">
          Show schedule
        </ButtonLink>
      </p>
    </>
  );

  return (
    <div className="pt-20 sm:pt-28">
      {clip ? (
        <PhotoBand video={clip} labelledBy="nature-heading" credit panelClassName="max-w-md">
          {panel}
        </PhotoBand>
      ) : still ? (
        <PhotoBand photo={still} labelledBy="nature-heading" credit panelClassName="max-w-md">
          {panel}
        </PhotoBand>
      ) : null}
    </div>
  );
}
