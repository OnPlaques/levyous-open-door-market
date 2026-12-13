// Eagle's Eye: scans every shop's recent days and keeps the owner's answers to each flag.
import { queryOptions } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";

import { fetchRecords } from "@/data/records";
import { localAuth } from "@/data/session";
import { supabase } from "@/integrations/supabase/client";
import { addDays, nairobiToday } from "@/lib/dates";
import {
  scanShops,
  withReviews,
  type ReviewedFlag,
  type ScanShop,
  type Verdict,
} from "@/lib/eagle-eye";

// The reviews table is newer than the generated database types, so it is read without them.
const db = supabase as unknown as SupabaseClient;

/** How many days back Eagle's Eye looks. */
export const SCAN_DAYS = 30;

export type EagleScan = {
  flags: ReviewedFlag[];
  shopNames: Record<string, string>;
  from: string;
  to: string;
  /** False until the reviews table exists, so flags still show but cannot be answered yet. */
  reviewsReady: boolean;
};

export async function fetchEagleScan(): Promise<EagleScan> {
  const to = nairobiToday();
  const from = addDays(to, -SCAN_DAYS);
  const [records, shopRes, reviewRes] = await Promise.all([
    fetchRecords({ shopId: null, from, to }),
    db.from("shops").select("id, name, created_at").limit(50),
    db.from("eagle_eye_reviews").select("flag_key, verdict").limit(5000),
  ]);
  if (shopRes.error) throw new Error(shopRes.error.message);

  const rows = (shopRes.data ?? []) as { id: string; name: string; created_at: string }[];
  const shops: ScanShop[] = rows.map((shop) => ({
    id: shop.id,
    createdOn: shop.created_at ? nairobiToday(new Date(shop.created_at)) : null,
  }));
  const shopNames = Object.fromEntries(rows.map((shop) => [shop.id, shop.name]));

  const reviews = new Map<string, Verdict>();
  for (const row of (reviewRes.data ?? []) as { flag_key: string; verdict: string }[]) {
    if (row.verdict === "normal" || row.verdict === "wrong") reviews.set(row.flag_key, row.verdict);
  }

  const flags = withReviews(scanShops({ records, shops, today: to, from }), reviews);
  return { flags, shopNames, from, to, reviewsReady: !reviewRes.error };
}

export const eagleEyeQueryOptions = queryOptions({
  queryKey: ["eagle-eye"],
  queryFn: fetchEagleScan,
  staleTime: 60_000,
});

/** Saves the owner's answer to a flag (`null` = unanswered). Returns a problem, or null. */
export async function reviewFlag(key: string, verdict: Verdict | null): Promise<string | null> {
  const problem = "We could not save that. Please try again.";
  if (verdict === null) {
    const { error } = await db.from("eagle_eye_reviews").delete().eq("flag_key", key);
    return error ? problem : null;
  }
  const auth = await localAuth();
  const { error } = await db.from("eagle_eye_reviews").upsert(
    {
      flag_key: key,
      verdict,
      reviewed_by: auth.user?.id ?? null,
      reviewed_at: new Date().toISOString(),
    },
    { onConflict: "flag_key" },
  );
  return error ? problem : null;
}
