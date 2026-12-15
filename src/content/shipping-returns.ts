import { plural } from "@/lib/utils";
import { emailLink, facts } from "./facts";
import { link, list, p, pending, steps, strong, type Block, type ContentSection } from "./rich-text";

/**
 * The words on /shipping-returns.
 *
 * DRAFT: the numbers (rates, countries, delivery estimates) come from
 * src/config/site.ts. Anything the owner has not confirmed there yet is shown
 * on the page as a clearly marked "still to be confirmed" note.
 *
 * TODO(owner): read this through, fill in the `fulfilment` and `returns`
 * values in src/config/site.ts, and change any wording that does not match
 * how you really work.
 */

const { shippingRows, freeShippingOver, responseTime } = facts;
const [letterRate, parcelRate] = shippingRows;

const shipsFromBlock: Block =
  facts.shipsFrom === null
    ? pending("where orders are posted from.")
    : p(`Orders are posted from ${facts.shipsFrom}.`);

const dispatchBlock: Block =
  facts.dispatchBusinessDays === null
    ? pending("how many business days it takes us to post an order after you pay.")
    : p(`We post orders within ${plural(facts.dispatchBusinessDays, "business day")} of payment.`);

const returnsWindowBlock: Block =
  facts.returnsWindowDays === null
    ? pending("how many days after delivery you have to ask for a return.")
    : p(
        `You can ask to return an item within ${plural(facts.returnsWindowDays, "day")} of it being delivered. `,
        "It needs to come back in the same condition it was sent in.",
      );

const changeOfMindBlock: Block =
  facts.changeOfMindPostage === null
    ? pending("who pays the return postage when you have simply changed your mind.")
    : p(
        facts.changeOfMindPostage === "buyer"
          ? "If you have simply changed your mind, you pay the postage to send the item back."
          : "If you have simply changed your mind, we pay the postage to send the item back.",
      );

const openedSealedBlock: Block =
  facts.acceptsOpenedSealed === null
    ? pending("whether sealed product can be returned once it has been opened.")
    : p(
        facts.acceptsOpenedSealed
          ? "Sealed product can be returned even after it has been opened."
          : "Sealed product can only be returned unopened, in its original factory wrap.",
      );

/** Shown before the rates table. */
export const shippingSections: readonly ContentSection[] = [
  {
    id: "where",
    title: "Where we ship",
    blocks: [
      p(`We ship to ${facts.shipsTo}. Checkout does not accept a delivery address anywhere else.`),
      shipsFromBlock,
      ...(facts.shipsToCount > 1
        ? [
            p(
              "If your parcel crosses a border, the customs office in your country may charge import duty or tax before it is delivered. Those charges are set by your country, are not included in our prices or shipping rates, and are paid by the person receiving the parcel.",
            ),
          ]
        : []),
    ],
  },
  {
    id: "cost",
    title: "What shipping costs",
    blocks: [
      p("There are two flat rates. Which one applies depends on what is in your order, not on how much you spend."),
    ],
  },
];

/** Shown straight after the rates table, inside the "What shipping costs" section. */
export const shippingCostNotes: readonly Block[] = [
  p(
    "A tracked letter only fits loose cards. One box, slab or pack of sleeves in the order makes it a parcel, and the whole order ships at the parcel rate.",
  ),
  ...(freeShippingOver
    ? [p(strong(`Orders of ${freeShippingOver} or more ship free`), ", with tracking, whichever rate would have applied.")]
    : []),
  p("Your cart shows the shipping price for your whole order before you pay."),
];

export const deliverySections: readonly ContentSection[] = [
  {
    id: "delivery-times",
    title: "How long delivery takes",
    blocks: [
      list(
        [strong(`${letterRate.label}: `), `usually ${letterRate.delivery}.`],
        [strong(`${parcelRate.label}: `), `usually ${parcelRate.delivery}.`],
      ),
      p(
        "Business days are Monday to Friday and do not include public holidays. These times are estimates, not guarantees.",
      ),
      dispatchBlock,
    ],
  },
  {
    id: "packing",
    title: "How we pack your order",
    blocks: [
      p(facts.packing),
      p(
        "A sleeve is a thin plastic pocket that protects the surface of a card. A top loader is a rigid plastic holder that stops it bending in the post.",
      ),
    ],
  },
  {
    id: "tracking",
    title: "Tracking your order",
    blocks: [
      p(
        "Every order is sent with tracking. If you ordered while signed in, the tracking number appears on the order in ",
        link("your account", "/account"),
        " once it has been posted.",
      ),
      p(
        "If you checked out as a guest, email ",
        emailLink(),
        " with your order number (it starts with PC-) and we will send you the tracking details.",
      ),
    ],
  },
  {
    id: "delivery-problems",
    title: "If your parcel is late, lost or damaged",
    blocks: [
      p(
        "If the tracking has stopped moving, the parcel is well past its estimate, or it arrives damaged, email ",
        emailLink(),
        " with your order number. For damage, add a few clear photos of the item and the packaging, and keep the packaging until we have replied.",
      ),
      p(`We reply ${responseTime} and will sort it out with you.`),
    ],
  },
];

export const returnsSections: readonly ContentSection[] = [
  {
    id: "returns",
    title: "Returns",
    blocks: [returnsWindowBlock, changeOfMindBlock, openedSealedBlock],
  },
  {
    id: "how-to-return",
    title: "How to return something",
    blocks: [
      steps(
        ["Email ", emailLink(), " with your order number, what you want to return and why. Photos help."],
        ["Wait for our reply before posting anything. We will tell you where to send it."],
        ["Pack the item at least as well as it was packed when it reached you, and send it with tracking."],
        [
          "Once it arrives and we have checked it, we refund you through Stripe to the payment method you paid with.",
        ],
      ),
    ],
  },
  {
    id: "not-as-described",
    title: "Wrong item, or not as described",
    blocks: [
      p(
        "If we sent the wrong item, or a card is not in the condition the listing said, that is our mistake. Email ",
        emailLink(),
        " with your order number and photos, and we will put it right.",
      ),
      p(
        "The ",
        link("condition guide", "/condition-guide"),
        " explains what each condition grade means, so you can check a card against the grade it was sold with.",
      ),
      p("Nothing on this page takes away rights you have under the consumer law where you live."),
    ],
  },
  {
    id: "cancelling",
    title: "Cancelling an order",
    blocks: [
      p(
        "Changed your mind straight after paying? Email ",
        emailLink(),
        " as soon as you can with your order number. If the order has not been posted yet, we will do our best to cancel it and refund you.",
      ),
    ],
  },
];
