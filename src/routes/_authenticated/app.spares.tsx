import { createFileRoute } from "@tanstack/react-router";

import { CatalogueEditor } from "@/components/admin/CatalogueEditor";
import { OwnerOnly } from "@/components/admin/Page";

export const Route = createFileRoute("/_authenticated/app/spares")({
  component: () => (
    <OwnerOnly>
      <CatalogueEditor
        section="spares"
        texts={{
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
            "When off, the Spare parts page shows that the list is being added. Goes live when you publish.",
          emptyHint:
            "Press “Add product”. For each part, enter its type (for example Motorbike parts), its name, the model or size and the price.",
          notPublishedHint:
            "Not published yet. Until you publish, customers see that the list is being added.",
        }}
      />
    </OwnerOnly>
  ),
});
