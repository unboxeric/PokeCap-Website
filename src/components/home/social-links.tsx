import { siteConfig } from "@/config/site";

const labels: Record<keyof typeof siteConfig.social, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  whatnot: "Whatnot",
};

/**
 * Links to PokeCap's social profiles. A network only appears once its address
 * is filled in under `social` in src/config/site.ts; with none filled in,
 * this renders nothing at all.
 */
export function SocialLinks({ className }: { className?: string }) {
  // Widened to plain strings so filling in an address never causes a type error here.
  const social: Record<string, string> = siteConfig.social;
  const networks = (Object.keys(labels) as (keyof typeof labels)[]).filter((key) => social[key]?.trim());
  if (networks.length === 0) return null;

  return (
    <div className={className}>
      <h3 className="display-sm">Find us elsewhere</h3>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
        {networks.map((key) => (
          <li key={key}>
            <a
              className="link inline-flex min-h-11 items-center"
              href={social[key].trim()}
              rel="noopener noreferrer"
              target="_blank"
            >
              {labels[key]}
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
