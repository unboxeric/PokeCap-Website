import { NewsletterForm } from "@/components/forms/newsletter-form";
import { siteConfig } from "@/config/site";
import { SocialLinks } from "./social-links";

/** Newsletter sign-up, plus social links once the owner has added some. */
export function NewsletterSection() {
  return (
    <section aria-labelledby="newsletter-heading" className="shell pt-20 sm:pt-28">
      <div className="sticker bg-foam mx-auto grid max-w-4xl items-center gap-x-12 gap-y-6 p-6 sm:p-9 md:grid-cols-2">
        <div>
          <h2 id="newsletter-heading" className="display-md">
            {siteConfig.name} news by email
          </h2>
          <p className="text-ink-soft mt-3 max-w-[40ch]">
            Sign up to hear when new cards and sealed product reach the shop.
          </p>
          <SocialLinks className="mt-6" />
        </div>
        <NewsletterForm source="home" tone="light" />
      </div>
    </section>
  );
}
