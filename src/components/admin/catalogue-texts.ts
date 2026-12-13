import type { ComponentProps } from "react";

import type { CatalogueEditor } from "./CatalogueEditor";

type Texts = ComponentProps<typeof CatalogueEditor>["texts"];

export const WHOLESALE_TEXTS: Texts = {
  title: "Wholesale products",
  description: "",
  typeExample: "For example Salt",
  nameExample: "For example Kensalt",
  packLabel: "Pack size",
  packExample: "For example 500 g bale or 50 kg sack",
  dialogHint: "",
  visibleTitle: "Show on website",
  visibleHint: "",
  emptyHint: "",
  notPublishedHint: "Not published",
};

export const HOUSEHOLD_TEXTS: Texts = {
  title: "Utensils and household items",
  description: "",
  typeExample: "For example Utensils",
  nameExample: "For example Cooking pot",
  packLabel: "Size or pack",
  packExample: "For example Large, or Set of 6",
  dialogHint: "",
  visibleTitle: "Show on website",
  visibleHint: "",
  emptyHint: "",
  notPublishedHint: "Not published",
};

export const SCHOOL_TEXTS: Texts = {
  title: "School items",
  description: "",
  typeExample: "For example Books and paper",
  nameExample: "For example Exercise book",
  packLabel: "Size or pack",
  packExample: "For example 96 pages",
  dialogHint: "",
  visibleTitle: "Show on website",
  visibleHint: "",
  emptyHint: "",
  notPublishedHint: "Not published",
};

export const AGRI_TEXTS: Texts = {
  title: "Farm supplies",
  description: "",
  typeExample: "For example Animal medicines",
  nameExample: "For example Cattle salt",
  packLabel: "Size or pack",
  packExample: "For example 2kg, or 1 litre",
  dialogHint: "",
  visibleTitle: "Show on website",
  visibleHint: "",
  emptyHint: "",
  notPublishedHint: "Not published",
};

export const SPARES_TEXTS: Texts = {
  title: "Spare parts",
  description: "",
  typeExample: "For example Motorbike parts",
  nameExample: "For example Brake pads",
  packLabel: "Size or model",
  packExample: "For example Boxer 150, or 12mm",
  dialogHint: "",
  visibleTitle: "Show on website",
  visibleHint: "",
  emptyHint: "",
  notPublishedHint: "Not published",
};
