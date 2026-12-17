import Image from "next/image";
import { ArrowSquareOutIcon, InstagramLogoIcon } from "@phosphor-icons/react/dist/ssr";
import { Logo } from "@/components/brand/logo";
import { CARD_IMAGE_SIZES } from "@/components/cards/card-art";
import { CapBadge } from "@/components/motion/cap-badge";
import { ScrollTilt } from "@/components/motion/home-scroll";
import { HomeSheen } from "@/components/motion/home-sheen";
import { capClass } from "@/components/ui/button";
import { Glass } from "@/components/ui/glass";
import { siteConfig } from "@/config/site";
import { socialProfiles } from "@/content/facts";
import { moreCardExamples } from "@/data/card-examples";
import { cn } from "@/lib/utils";

/** "https://www.instagram.com/pokecapcollects/" becomes "@pokecapcollects". Null if the link has no profile name. */
function handleFrom(href: string): string | null {
  try {
    const name = new URL(href).pathname.split("/").find(Boolean);
    return name ? `@${name}` : null;
  } catch {
    return null;
  }
}

/**
 * Three card photos tucked behind the glass, so the pane has colour to look
 * through: the last three extra example cards. The hero's hand shows the
 * owner's five and the pile beside "How selling works" takes the first extra
 * ones, so these are not the same few cards again.
 *
 * They ask for the same size of file as every other card photo on the page
 * (CARD_IMAGE_SIZES), a little bigger than they are drawn here, because the
 * "We pay by" band higher up has already downloaded that file: no second copy.
 */
const behind = moreCardExamples.slice(-3);
const tucked = [
  "-left-2 top-6 -rotate-[14deg] sm:left-[4%]",
  "right-[2%] -top-8 rotate-[9deg] max-sm:hidden",
  "right-[14%] -bottom-10 -rotate-[6deg]",
];

/**
 * "Follow along on Instagram": one Liquid Glass panel near the end of the home
 * page, with the glossy PokeCap logo, our Instagram name and a link that opens
 * the profile in a new tab. A few example card photos are tucked behind the
 * glass (scenery only, hidden from screen readers), and the panel swings
 * up from a slight tilt as it scrolls in (still under reduced motion).
 *
 * Other networks, once filled in under `social` in src/config/site.ts, show as
 * plain links under the button. With no Instagram link set the panel is not
 * shown at all. No follower counts or claims: just an invitation.
 */
export function InstagramPanel({ className }: { className?: string }) {
  const profiles = socialProfiles();
  const instagram = profiles.find((profile) => profile.key === "instagram");
  if (!instagram) return null;
  const handle = handleFrom(instagram.href);
  const others = profiles.filter((profile) => profile.key !== "instagram");

  return (
    <section aria-labelledby="instagram-heading" className={cn("shell", className)}>
      <div className="glass-stage glass-stage-cool relative">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
          {behind.map((card, index) => (
            <Image
              key={card.id}
              src={card.src}
              alt=""
              width={card.width}
              height={card.height}
              sizes={CARD_IMAGE_SIZES}
              loading="lazy"
              className={cn(
                "absolute aspect-[63/88] h-auto w-[clamp(6rem,13vw,10rem)] rounded-[var(--radius-card)] object-cover shadow-float ring-2 ring-pine",
                tucked[index],
              )}
            />
          ))}
        </div>

        <ScrollTilt from={{ y: 70, rotateX: 14, rotate: -1.5 }} settle={0.7}>
          <Glass
            variant="panel"
            className="relative mx-auto grid max-w-4xl items-center gap-x-10 gap-y-6 overflow-clip p-6 [--glass-tint:rgb(255_255_255/0.72)] sm:p-10 md:grid-cols-[auto_minmax(0,1fr)]"
          >
            <HomeSheen />
            <div className="flex items-center gap-4 md:flex-col md:items-center">
              <Logo width={190} className="max-sm:w-[150px]" />
              <CapBadge tone="berry" size="md" tilt={-10}>
                <InstagramLogoIcon weight="duotone" />
              </CapBadge>
            </div>

            <div>
              <h2 id="instagram-heading" className="display-md">
                Follow along on Instagram
              </h2>
              <p className="mt-3 max-w-[48ch] text-[1.05rem] leading-relaxed">
                Come and see what {siteConfig.name} is up to between shows, and say hi.
              </p>
              {handle ? <p className="mt-3 font-display text-2xl font-bold break-words">{handle}</p> : null}
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <a
                  href={instagram.href}
                  rel="noopener noreferrer"
                  target="_blank"
                  className={capClass({ tone: "lagoon" })}
                >
                  <InstagramLogoIcon aria-hidden="true" weight="bold" className="size-5" />
                  Follow us on Instagram
                  <ArrowSquareOutIcon aria-hidden="true" weight="bold" className="size-5" />
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
                {others.map((profile) => (
                  <a
                    key={profile.key}
                    className="link inline-flex min-h-11 items-center"
                    href={profile.href}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {profile.label}
                    <span className="visually-hidden"> (opens in a new tab)</span>
                  </a>
                ))}
              </div>
            </div>
          </Glass>
        </ScrollTilt>
      </div>
    </section>
  );
}
