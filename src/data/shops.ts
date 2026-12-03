import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export type Shop = {
  id: string;
  name: string;
  kind: "main" | "branch";
  location: string;
  phone: string;
  openingCash: number;
  openingFloat: number;
  openingTill: number;
};

export type ShopInput = Omit<Shop, "id" | "kind">;

export async function fetchShops(): Promise<Shop[]> {
  const { data, error } = await supabase
    .from("shops")
    .select("id, name, kind, location, phone, opening_cash, opening_float, opening_till")
    .order("sort_order")
    .limit(50);
  if (error) throw new Error(error.message);
  return (data ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    kind: s.kind === "main" ? "main" : "branch",
    location: s.location,
    phone: s.phone,
    openingCash: Number(s.opening_cash),
    openingFloat: Number(s.opening_float),
    openingTill: Number(s.opening_till),
  }));
}

export const shopsQueryOptions = queryOptions({ queryKey: ["shops"], queryFn: fetchShops });

/** Admin only (enforced by the database). Returns a problem, or null when saved. */
export async function updateShop(id: string, input: ShopInput): Promise<string | null> {
  const { error } = await supabase
    .from("shops")
    .update({
      name: input.name,
      location: input.location,
      phone: input.phone,
      opening_cash: input.openingCash,
      opening_float: input.openingFloat,
      opening_till: input.openingTill,
    })
    .eq("id", id);
  if (error) return "We could not save the shop. Please try again.";

  const { data: auth } = await supabase.auth.getUser();
  if (auth.user) {
    await supabase.from("audit_log").insert({
      actor_id: auth.user.id,
      action: "shop.updated",
      details: { shop_id: id, ...input },
    });
  }
  return null;
}
