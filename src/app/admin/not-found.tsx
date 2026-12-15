import { ButtonLink } from "@/components/ui/button";

/** Shown inside the admin area when an entry in the address does not exist (any more). */
export default function AdminNotFound() {
  return (
    <div className="rounded-[1.125rem] border-2 border-pine/25 bg-paper p-6">
      <h1 className="display-sm">That entry is not here</h1>
      <p className="mt-2 max-w-[56ch] text-ink-soft">
        It may have been deleted, or the link may be old. Nothing is wrong with the rest of the admin area.
      </p>
      <div className="mt-5">
        <ButtonLink href="/admin" tone="lagoon">
          Go to the overview
        </ButtonLink>
      </div>
    </div>
  );
}
