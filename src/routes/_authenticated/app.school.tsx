import { createFileRoute } from "@tanstack/react-router";

import { CatalogueEditor } from "@/components/admin/CatalogueEditor";
import { OwnerOnly } from "@/components/admin/Page";

export const Route = createFileRoute("/_authenticated/app/school")({
  component: () => (
    <OwnerOnly>
      <CatalogueEditor
        section="school"
        texts={{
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
        }}
      />
    </OwnerOnly>
  ),
});
