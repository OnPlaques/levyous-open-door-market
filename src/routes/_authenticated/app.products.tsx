import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { CatalogueEditor } from "@/components/admin/CatalogueEditor";
import {
  AGRI_TEXTS,
  HOUSEHOLD_TEXTS,
  SCHOOL_TEXTS,
  SPARES_TEXTS,
  WHOLESALE_TEXTS,
} from "@/components/admin/catalogue-texts";
import { OwnerOnly } from "@/components/admin/Page";
import type { Section } from "@/data/catalogue";

const LISTS: { section: Section; label: string; texts: typeof WHOLESALE_TEXTS }[] = [
  { section: "household", label: "Household", texts: HOUSEHOLD_TEXTS },
  { section: "wholesale", label: "Wholesale", texts: WHOLESALE_TEXTS },
  { section: "school", label: "School", texts: SCHOOL_TEXTS },
  { section: "agri", label: "Farm", texts: AGRI_TEXTS },
  { section: "spares", label: "Spare parts", texts: SPARES_TEXTS },
];

function Products() {
  const [active, setActive] = useState<Section>("household");
  const list = LISTS.find((l) => l.section === active) ?? LISTS[0]!;
  return (
    <OwnerOnly>
      <div role="tablist" aria-label="Product lists" className="mb-6 flex flex-wrap gap-2">
        {LISTS.map((l) => (
          <button
            key={l.section}
            type="button"
            role="tab"
            aria-selected={l.section === active}
            onClick={() => setActive(l.section)}
            className={
              "rounded-full border px-4 py-2 text-sm font-semibold transition-colors " +
              (l.section === active
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-foreground hover:bg-muted")
            }
          >
            {l.label}
          </button>
        ))}
      </div>
      <div key={list.section} className="admin-view">
        <CatalogueEditor section={list.section} texts={list.texts} />
      </div>
    </OwnerOnly>
  );
}

export const Route = createFileRoute("/_authenticated/app/products")({ component: Products });
