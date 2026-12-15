/**
 * The four kinds of thing PokeCap buys, in the words the /sell page uses.
 * Shared by the moving strip under the hero and the "What we buy" section.
 */
export const buying = [
  {
    id: "singles",
    title: "Single cards",
    body: "Individual cards, whether they live loose, in sleeves or in a binder.",
  },
  {
    id: "sealed",
    title: "Sealed product",
    body: "Boxes, packs and other items that are still factory sealed.",
  },
  {
    id: "graded",
    title: "Graded slabs",
    body: "Cards already graded and sealed in a case by a grading company.",
  },
  {
    id: "collections",
    title: "Whole collections",
    body: "Binders, boxes and mixed lots. You do not need to list every card.",
  },
] as const;

export type BuyingId = (typeof buying)[number]["id"];
