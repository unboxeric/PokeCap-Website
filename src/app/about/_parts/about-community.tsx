import { ArrowSquareOutIcon, InstagramLogoIcon } from "@phosphor-icons/react/dist/ssr";
import { CapBadge } from "@/components/motion/cap-badge";
import { Glass } from "@/components/ui/glass";
import { capClass } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { community } from "@/content/about";
import { socialProfiles } from "@/content/facts";

/**
 * "The community is the best part": a few words on why we love the local card
 * scene, and our Instagram on a Liquid Glass panel over a soft wash of colour.
 * The panel only shows when the Instagram link in src/config/site.ts is set.
 */

/** "https://www.instagram.com/pokecapcollects/" -> "@pokecapcollects". Null if the link has no profile name. */
export function instagramHandle(href: string): string | null {
  try {
    const name = new URL(href).pathname.split("/").find(Boolean);
    return name ? `@${name}` : null;
  } catch {
    return null;
  }
}

export function AboutCommunity() {
  const instagram = socialProfiles().find((profile) => profile.key === "instagram");
  const handle = instagram ? instagramHandle(instagram.href) : null;

  return (
    <section
      id="community"
      aria-labelledby="community-heading"
      className="grid scroll-mt-28 grid-cols-1 items-center gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]"
    >
      <div className="prose-measure">
        <h2 id="community-heading" className="display-md">
          {community.heading}
        </h2>
        <div className="mt-4 flex flex-col gap-4">
          {community.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </div>

      {instagram ? (
        // .glass-stage paints soft colour behind the pane so the glass has something to show.
        <div className="glass-stage glass-stage-cool">
          <Glass variant="panel" className="group relative flex flex-col items-start gap-4 p-6 sm:p-8">
            <CapBadge tone="butter" size="lg" tilt={-8} className="-mt-14 sm:-mt-16">
              <InstagramLogoIcon weight="duotone" />
            </CapBadge>
            <h3 className="display-sm">Follow along on Instagram</h3>
            <p className="text-ink-soft">
              Come and see what the five of us are up to, and say hi to {siteConfig.name} there too.
            </p>
            {handle ? <p className="font-display text-2xl font-bold break-words">{handle}</p> : null}
            <a
              href={instagram.href}
              rel="noopener noreferrer"
              target="_blank"
              className={capClass({ tone: "lagoon" }, "mt-1")}
            >
              Open our Instagram
              <ArrowSquareOutIcon aria-hidden="true" weight="bold" className="size-5" />
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          </Glass>
        </div>
      ) : null}
    </section>
  );
}
