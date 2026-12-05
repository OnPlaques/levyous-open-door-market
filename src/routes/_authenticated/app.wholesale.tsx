import { createFileRoute } from "@tanstack/react-router";

import { CatalogueEditor } from "@/components/admin/CatalogueEditor";
import { OwnerOnly } from "@/components/admin/Page";

export const Route = createFileRoute("/_authenticated/app/wholesale")({
  component: () => (
    <OwnerOnly>
      <CatalogueEditor
        section="wholesale"
        texts={{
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
        }}
      />
    </OwnerOnly>
  ),
});
