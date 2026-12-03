import { queryOptions } from "@tanstack/react-query";

import { getPublishedCatalogue } from "./published-catalogue.functions";

/** The published catalogue for the public website, kept for five minutes. */
export const publishedCatalogueQueryOptions = queryOptions({
  queryKey: ["published-catalogue"],
  queryFn: () => getPublishedCatalogue(),
  staleTime: 5 * 60_000,
});
