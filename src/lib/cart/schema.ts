import { z } from "zod";
import { MAX_LINES } from "./limits";

/** Input of the refreshCart server action: the product IDs in the shopper's cart. */
export const refreshCartSchema = z.array(z.uuid()).max(MAX_LINES);

export type RefreshCartInput = z.infer<typeof refreshCartSchema>;
