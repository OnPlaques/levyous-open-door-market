import { createFileRoute } from "@tanstack/react-router";

import { CatalogueEditor } from "@/components/admin/CatalogueEditor";
import { OwnerOnly } from "@/components/admin/Page";

export const Route = createFileRoute("/_authenticated/app/agri")({
  component: () => (
    <OwnerOnly>
      <CatalogueEditor
        section="agri"
        texts={{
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
            "When off, the Farm supplies page shows that the list is being added. Goes live when you publish.",
          emptyHint:
            "Press “Add product”. For each item, enter its type (for example Pesticides), its name, the size and the price.",
          notPublishedHint:
            "Not published yet. Until you publish, customers see that the list is being added.",
        }}
      />
    </OwnerOnly>
  ),
});
