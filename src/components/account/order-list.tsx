import Link from "next/link";
import { Chip } from "@/components/ui/chip";
import { dateAttribute, formatDate, orderStatusWording } from "@/lib/account/status";
import type { OrderStatus, OrderSummary } from "@/lib/account/types";
import { formatMoney, plural } from "@/lib/utils";

/** An order's status as a labelled chip. The words carry the meaning; the colour is a bonus. */
export function OrderStatusChip({ status }: { status: OrderStatus }) {
  const wording = orderStatusWording[status];
  return (
    <Chip tone={wording.tone}>
      <span className="visually-hidden">Status: </span>
      {wording.label}
    </Chip>
  );
}

/** "Charizard ex, Pikachu ex and 2 more" from the first few item names. */
function itemsLine(order: OrderSummary): string {
  const names = order.itemNames;
  if (names.length === 0) return plural(order.itemCount, "item");
  const further = order.lineCount - names.length;
  return further > 0 ? `${names.join(", ")} and ${further} more` : names.join(", ");
}

interface OrderListProps {
  orders: OrderSummary[];
  /** Heading level for each order number, so the list fits under any page outline. */
  headingLevel?: 2 | 3;
}

/** The customer's orders, newest first. Each order number links to its page. */
export function OrderList({ orders, headingLevel = 2 }: OrderListProps) {
  const Heading = `h${headingLevel}` as const;

  return (
    <ul className="flex flex-col gap-3">
      {orders.map((order) => (
        <li
          key={order.id}
          className="relative rounded-2xl border-2 border-pine/30 bg-white/70 p-4 transition-colors hover:bg-white sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div className="min-w-0">
              <Heading className="font-display text-[1.15rem] leading-tight font-semibold">
                {/* The stretched ::after makes the whole card one link, with one focus ring around it. */}
                <Link
                  href={`/account/orders/${order.id}`}
                  className="decoration-lagoon after:absolute after:inset-0 after:rounded-2xl hover:underline focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-ink"
                >
                  <span className="visually-hidden">Order </span>
                  <span className="tabular">{order.orderNumber}</span>
                </Link>
              </Heading>
              <p className="mt-1 text-[0.95rem] text-ink-soft">
                Placed <time dateTime={dateAttribute(order.createdAt)}>{formatDate(order.createdAt)}</time>
                {" · "}
                {plural(order.itemCount, "item")}
              </p>
            </div>
            {/* Side by side on a phone, where this block wraps under the order number; stacked on the right from tablet up. */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 sm:flex-col sm:items-end">
              <OrderStatusChip status={order.status} />
              <p className="tabular font-display text-[1.15rem] font-semibold">
                <span className="visually-hidden">Total: </span>
                {formatMoney(order.totalCents, order.currency)}
              </p>
            </div>
          </div>
          <p className="mt-2 [overflow-wrap:anywhere]">{itemsLine(order)}</p>
        </li>
      ))}
    </ul>
  );
}
