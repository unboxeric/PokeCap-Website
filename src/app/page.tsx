import { siteConfig } from "@/config/site";
import { ButtonLink } from "@/components/ui/button";

/** Temporary home page: the landing page replaces this file. */
export default function HomePage() {
  return (
    <div className="shell py-16">
      <h1 className="display-xl">{siteConfig.tagline}</h1>
      <p className="lede mt-4">{siteConfig.description}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/sell" tone="caramel">
          Sell us your cards
        </ButtonLink>
        <ButtonLink href="/schedule" tone="lagoon">
          Vending schedule
        </ButtonLink>
      </div>
    </div>
  );
}
