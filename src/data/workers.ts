import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export type Worker = {
  id: string;
  fullName: string;
  email: string;
  shopId: string | null;
  active: boolean;
  mustChangePassword: boolean;
};

/** Admin only: the database returns nothing useful to anyone else. */
export async function fetchWorkers(): Promise<Worker[]> {
  const { data: roles, error: rolesError } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("role", "worker")
    .limit(500);
  if (rolesError) throw new Error(rolesError.message);
  const ids = (roles ?? []).map((r) => r.user_id);
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, shop_id, active, must_change_password")
    .in("id", ids)
    .order("full_name")
    .limit(500);
  if (error) throw new Error(error.message);
  return (data ?? []).map((p) => ({
    id: p.id,
    fullName: p.full_name,
    email: p.email,
    shopId: p.shop_id,
    active: p.active,
    mustChangePassword: p.must_change_password,
  }));
}

export const workersQueryOptions = queryOptions({ queryKey: ["workers"], queryFn: fetchWorkers });
