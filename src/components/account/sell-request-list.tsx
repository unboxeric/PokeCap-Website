import { CaretDownIcon } from "@phosphor-icons/react/dist/ssr";
import { siteConfig } from "@/config/site";
import { Chip } from "@/components/ui/chip";
import { dateAttribute, formatDate, submissionStatusWording } from "@/lib/account/status";
import type { SellRequest } from "@/lib/account/types";
import { COLLECTION_TYPES, optionLabel } from "@/lib/forms/options";
import { formatMoney } from "@/lib/utils";

/** The customer's "sell us your cards" requests: what they sent, where it is up to, and any offer. */
export function SellRequestList({ requests }: { requests: SellRequest[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {requests.map((request) => {
        const wording = submissionStatusWording[request.status];
        const headingId = `sell-request-${request.id}`;
        return (
          <li key={request.id}>
            <article aria-labelledby={headingId} className="sticker p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <div className="min-w-0">
                  <h2 id={headingId} className="display-sm">
                    {optionLabel(COLLECTION_TYPES, request.collectionType) || "Sell request"}
                  </h2>
                  <p className="mt-1 text-[0.95rem] text-ink-soft">
                    Sent <time dateTime={dateAttribute(request.createdAt)}>{formatDate(request.createdAt)}</time>
                    {request.estimatedCount
                      ? ` · about ${request.estimatedCount.toLocaleString(siteConfig.formatLocale)} ${request.estimatedCount === 1 ? "item" : "items"}`
                      : null}
                  </p>
                </div>
                <Chip tone={wording.tone}>
                  <span className="visually-hidden">Status: </span>
                  {wording.label}
                </Chip>
              </div>

              <p className="mt-3">{wording.detail}</p>

              {request.offerCents !== null ? (
                <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <span className="font-bold">Our offer</span>
                  <span className="price-tag">{formatMoney(request.offerCents)}</span>
                </p>
              ) : null}

              {/* A native disclosure: the full text is one click (or Enter) away, and works without JavaScript. */}
              <details className="group mt-4 rounded-xl border-2 border-dashed border-pine/25 bg-foam">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-3.5 font-bold [&::-webkit-details-marker]:hidden">
                  What you told us
                  <CaretDownIcon
                    aria-hidden="true"
                    weight="bold"
                    className="size-5 shrink-0 transition-transform group-open:rotate-180"
                  />
                </summary>
                <p className="px-3.5 pb-3.5 whitespace-pre-line [overflow-wrap:anywhere]">{request.description}</p>
              </details>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
