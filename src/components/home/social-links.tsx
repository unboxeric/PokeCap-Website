import { socialProfiles } from "@/content/facts";

/**
 * Links to PokeCap's social profiles. A network only appears once its address
 * is filled in under `social` in src/config/site.ts (and is an https link);
 * with none filled in, this renders nothing at all.
 */
export function SocialLinks({ className }: { className?: string }) {
  const profiles = socialProfiles();
  if (profiles.length === 0) return null;

  return (
    <section aria-labelledby="social-heading" className={className}>
      <h2 id="social-heading" className="display-sm">
        Find us elsewhere
      </h2>
      <ul role="list" className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
        {profiles.map((profile) => (
          <li key={profile.key}>
            <a
              className="link inline-flex min-h-11 items-center"
              href={profile.href}
              rel="noopener noreferrer"
              target="_blank"
            >
              {profile.label}
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
