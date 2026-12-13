import type { ComponentProps } from "react";

import type { CatalogueEditor } from "./CatalogueEditor";

type Texts = ComponentProps<typeof CatalogueEditor>["texts"];

export const WHOLESALE_TEXTS: Texts = {
  title: "Wholesale products",
  description:
    "Add what you sell in bulk, set the price, and tick which products are available. Customers can only add available products.",
  typeExample: "For example Salt",
  nameExample: "For example Kensalt",
  packLabel: "Pack size",
  packExample: "For example 500 g bale or 50 kg sack",
  dialogHint:
    "The type groups similar products. If a product is not available, customers are offered other available products of the same type.",
  visibleTitle: "Show prices and ordering on the website",
  visibleHint:
    "When off, customers see the general product list instead. Goes live when you publish.",
  emptyHint:
    "Press “Add product”. For each one, enter its type (for example Salt), the brand or name, the pack size and the price.",
  notPublishedHint: "Not published yet. Until you publish, the website shows its general list.",
};

export const HOUSEHOLD_TEXTS: Texts = {
  title: "Utensils and household items",
  description:
    "Add the utensils and household items you sell, with their prices. Untick Available to hide an item from the website.",
  typeExample: "For example Utensils",
  nameExample: "For example Cooking pot",
  packLabel: "Size or pack",
  packExample: "For example Large, or Set of 6",
  dialogHint:
    "The type groups similar items on the website, for example Utensils, Plastics or Cleaning.",
  visibleTitle: "Show this list on the website",
  visibleHint:
    "When off, the Utensils and household items page tells customers there are no products yet and to check back later. Goes live when you publish.",
  emptyHint:
    "Press “Add product”. For each item, enter its type (for example Utensils), its name, the size and the price.",
  notPublishedHint:
    "Not published yet. Until you publish, customers are told there are no products yet and to check back later.",
};

export const SCHOOL_TEXTS: Texts = {
  title: "School items",
  description:
    "Set the price of every school item. Customers see these prices when they pick items for school. Untick Available to hide an item.",
  typeExample: "For example Books and paper",
  nameExample: "For example Exercise book",
  packLabel: "Size or pack",
  packExample: "For example 96 pages",
  dialogHint:
    "The type groups similar items on the website, for example Books and paper, Shoes or Personal care.",
  visibleTitle: "Show prices and ordering on the website",
  visibleHint:
    "When off, the school page shows the general list with “Ask for price”. Goes live when you publish.",
  emptyHint:
    "Press “Add product”. For each item, enter its type, its name, the size and the price.",
  notPublishedHint:
    "Not published yet. Until you publish, customers see the general list with “Ask for price”.",
};

export const AGRI_TEXTS: Texts = {
  title: "Farm supplies",
  description:
    "Add the farm supplies you sell (animal salt, medicines, pesticides, seeds and more) with their prices. Untick Available to hide an item from the website.",
  typeExample: "For example Animal medicines",
  nameExample: "For example Cattle salt",
  packLabel: "Size or pack",
  packExample: "For example 2kg, or 1 litre",
  dialogHint:
    "The type groups similar items on the website, for example Animal salt, Animal medicines, Pesticides or Seeds.",
  visibleTitle: "Show this list on the website",
  visibleHint:
    "When off, the Farm supplies page tells customers there are no products yet and to check back later. Goes live when you publish.",
  emptyHint:
    "Press “Add product”. For each item, enter its type (for example Pesticides), its name, the size and the price.",
  notPublishedHint:
    "Not published yet. Until you publish, customers are told there are no products yet and to check back later.",
};

export const SPARES_TEXTS: Texts = {
  title: "Spare parts",
  description:
    "Add the spare parts you sell with their prices. Untick Available to hide an item from the website.",
  typeExample: "For example Motorbike parts",
  nameExample: "For example Brake pads",
  packLabel: "Size or model",
  packExample: "For example Boxer 150, or 12mm",
  dialogHint:
    "The type groups similar parts on the website, for example Motorbike parts, Bicycle parts or Filters.",
  visibleTitle: "Show this list on the website",
  visibleHint:
    "When off, the Spare parts page tells customers there are no products yet and to check back later. Goes live when you publish.",
  emptyHint:
    "Press “Add product”. For each part, enter its type (for example Motorbike parts), its name, the model or size and the price.",
  notPublishedHint:
    "Not published yet. Until you publish, customers are told there are no products yet and to check back later.",
};
