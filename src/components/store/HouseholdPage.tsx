import cookwareImg from "@/assets/shop/cookware-wide.webp";
import { HOUSEHOLD_PAGE } from "@/config/store";

import { PriceListPage } from "./PriceListPage";

export function HouseholdPage(props: { open: boolean; onClose: () => void }) {
  return (
    <PriceListPage
      list="household"
      copy={HOUSEHOLD_PAGE}
      images={[{ src: cookwareImg, alt: "Non-stick pans and a cooking set", fit: "white" }]}
      {...props}
    />
  );
}
