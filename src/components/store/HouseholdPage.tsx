import { HOUSEHOLD_PAGE } from "@/config/store";

import { PriceListPage } from "./PriceListPage";

export function HouseholdPage(props: { open: boolean; onClose: () => void }) {
  return (
    <PriceListPage list="household" copy={HOUSEHOLD_PAGE} {...props} />
  );
}
