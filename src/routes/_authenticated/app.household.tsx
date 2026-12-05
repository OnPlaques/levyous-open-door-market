import { createFileRoute } from "@tanstack/react-router";

import { CatalogueEditor } from "@/components/admin/CatalogueEditor";
import { OwnerOnly } from "@/components/admin/Page";

export const Route = createFileRoute("/_authenticated/app/household")({
  component: () => (
    <OwnerOnly>
      <CatalogueEditor
        section="household"
        texts={{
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
            "When off, the Utensils and household items page shows that the list is being added. Goes live when you publish.",
          emptyHint:
            "Press “Add product”. For each item, enter its type (for example Utensils), its name, the size and the price.",
          notPublishedHint: "Not published yet. Until you publish, customers see that the list is being added.",
        }}
      />
    </OwnerOnly>
  ),
});
