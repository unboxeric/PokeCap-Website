import { CalendarBlankIcon } from "@phosphor-icons/react/dist/ssr";
import { BottleCap } from "@/components/home/bottle-cap";
import { ButtonLink } from "@/components/ui/button";
import { glassClass } from "@/components/ui/glass";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { socialLinks } from "./links";

/**
 * What the schedule page shows when there is nothing on the schedule: it says
 * so plainly, then points to the things a visitor can still do. Social links
 * appear only for networks that have an address in src/config/site.ts.
 */
export function ScheduleEmpty({ className }: { className?: string }) {
  const socials = socialLinks(siteConfig.social);

  return (
    // A Liquid Glass panel over a wash of colour (the stage is the wrapper).
    <div className={cn("glass-stage glass-stage-cool", className)}>
      <section aria-labelledby="schedule-empty-heading" className={cn("p-6 sm:p-8", glassClass("panel"))}>
        <div className="flex flex-col items-start gap-x-7 gap-y-5 sm:flex-row">
          <BottleCap tone="butter" className="w-20 sm:w-24">
            <CalendarBlankIcon weight="duotone" className="size-9 text-teal-deep sm:size-11" />
          </BottleCap>

          <div className="min-w-0">
            <h2 id="schedule-empty-heading" className="display-md">
              No dates announced yet
            </h2>
            <p className="mt-3 max-w-[56ch]">
              We have not announced our next show. As soon as a table is booked, the date and the place will be listed
              on this page.
            </p>
            <p className="mt-3 max-w-[56ch]">
              You do not have to wait for a show. Tell us about the cards you would like to sell, or send us a message,
              and we will reply by email.
            </p>

            <div className="mt-6 flex flex-wrap gap-x-4 gap-y-4">
              <ButtonLink href="/sell" tone="caramel">
                Sell us your cards
              </ButtonLink>
              <ButtonLink href="/contact" tone="paper">
                Contact us
              </ButtonLink>
            </div>

            {socials.length > 0 ? (
              <div className="mt-6">
                <p id="schedule-empty-social" className="font-bold">
                  You can also find us on
                </p>
                <ul aria-labelledby="schedule-empty-social" className="mt-1 flex flex-wrap gap-x-6">
                  {socials.map((social) => (
                    <li key={social.key}>
                      <a
                        className="link inline-flex min-h-11 items-center"
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {social.label}
                        <span className="visually-hidden"> (opens in a new tab)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
