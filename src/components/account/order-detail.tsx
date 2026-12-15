import Link from "next/link";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import { siteConfig } from "@/config/site";
import { dateAttribute, formatDate, orderStatusWording, orderTimeline } from "@/lib/account/status";
import type { Order, ShippingAddress } from "@/lib/account/types";
import { formatMoney, plural } from "@/lib/utils";
import { AccountPanel } from "./account-parts";
import { OrderStatusChip } from "./order-list";
import { OrderTimeline } from "./order-timeline";

/** "CA" becomes "Canada". Anything that is not a known two-letter code is shown as it was stored. */
function countryName(code: string | null): string | null {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return code;
  try {
    return new Intl.DisplayNames(siteConfig.formatLocale, { type: "region" }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

function addressLines(name: string | null, address: ShippingAddress | null): string[] {
  if (!address) return name ? [name] : [];
  const cityLine = [address.city, address.state, address.postalCode].filter(Boolean).join(" ");
  return [name, address.line1, address.line2, cityLine, countryName(address.country)].filter(
    (line): line is string => Boolean(line),
  );
}

/** Everything about one order: where it is up to, what was in it, what it cost and where it went. */
export function OrderDetail({ order }: { order: Order }) {
  const wording = orderStatusWording[order.status];
  const shipTo = addressLines(order.shippingName, order.shippingAddress);
  const money = (cents: number) => formatMoney(cents, order.currency);

  return (
    <>
      <p className="mb-4">
        <Link href="/account/orders" className="link inline-flex min-h-11 items-center gap-1.5">
          <ArrowLeftIcon aria-hidden="true" weight="bold" className="size-4" />
          All orders
        </Link>
      </p>

      <header className="mb-7">
        <h1 className="display-md">
          Order <span className="tabular">{order.orderNumber}</span>
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <OrderStatusChip status={order.status} />
          <p className="text-ink-soft">
            Placed <time dateTime={dateAttribute(order.createdAt)}>{formatDate(order.createdAt)}</time>
          </p>
        </div>
        <p className="lede mt-3">{wording.detail}</p>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <AccountPanel heading="Items" headingId="order-items-heading">
          <ul className="flex flex-col divide-y-2 divide-dashed divide-pine/20">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-4 py-3 first:pt-0">
                <div className="min-w-0">
                  <p className="font-bold [overflow-wrap:anywhere]">{item.productName}</p>
                  <p className="tabular text-[0.95rem] text-ink-soft">
                    {item.quantity} × {money(item.unitPriceCents)}
                  </p>
                </div>
                <p className="tabular shrink-0 font-bold">
                  <span className="visually-hidden">Line total: </span>
                  {money(item.unitPriceCents * item.quantity)}
                </p>
              </li>
            ))}
          </ul>

          <dl className="mt-2 flex flex-col gap-1.5 border-t-2 border-pine/30 pt-4">
            <div className="flex justify-between gap-4">
              <dt>Subtotal ({plural(order.itemCount, "item")})</dt>
              <dd className="tabular">{money(order.subtotalCents)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>Shipping</dt>
              <dd className="tabular">{order.shippingCents === 0 ? "Free" : money(order.shippingCents)}</dd>
            </div>
            {order.taxCents > 0 ? (
              <div className="flex justify-between gap-4">
                <dt>Tax</dt>
                <dd className="tabular">{money(order.taxCents)}</dd>
              </div>
            ) : null}
            <div className="mt-1.5 flex items-baseline justify-between gap-4 border-t-2 border-dashed border-pine/25 pt-3">
              <dt className="font-display text-[1.15rem] font-semibold">Total</dt>
              <dd className="tabular font-display text-[1.35rem] font-semibold">{money(order.totalCents)}</dd>
            </div>
          </dl>
        </AccountPanel>

        <div className="flex flex-col gap-6">
          <AccountPanel heading="Progress" headingId="order-progress-heading" className="bg-foam">
            <OrderTimeline steps={orderTimeline(order)} />
          </AccountPanel>

          {order.trackingNumber || order.trackingUrl ? (
            <AccountPanel heading="Tracking" headingId="order-tracking-heading">
              {order.trackingNumber ? (
                <p>
                  Tracking number: <span className="tabular font-bold [overflow-wrap:anywhere]">{order.trackingNumber}</span>
                </p>
              ) : null}
              {order.trackingUrl ? (
                <p className="mt-2">
                  <a
                    className="link inline-flex min-h-11 items-center"
                    href={order.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Track this parcel
                    <span className="visually-hidden"> (opens the carrier&apos;s website in a new tab)</span>
                  </a>
                </p>
              ) : null}
            </AccountPanel>
          ) : null}

          {shipTo.length > 0 ? (
            <AccountPanel heading="Shipping to" headingId="order-address-heading">
              <address className="not-italic [overflow-wrap:anywhere]">
                {shipTo.map((line, index) => (
                  <span key={index} className="block">
                    {line}
                  </span>
                ))}
              </address>
            </AccountPanel>
          ) : null}
        </div>
      </div>

      <p className="mt-7 text-[0.95rem] text-ink-soft">
        A question about this order? Email{" "}
        <a className="link [overflow-wrap:anywhere]" href={`mailto:${siteConfig.contact.email}`}>
          {siteConfig.contact.email}
        </a>{" "}
        and mention <span className="tabular">{order.orderNumber}</span>. We reply {siteConfig.contact.responseTime}.
      </p>
    </>
  );
}
