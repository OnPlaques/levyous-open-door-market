import { queryOptions } from "@tanstack/react-query";

import type { SupabaseClient } from "@supabase/supabase-js";

import { parseTracks, type Account } from "@/lib/daily-record";
import { supabase } from "@/integrations/supabase/client";

export type Worker = {
  id: string;
  fullName: string;
  email: string;
  shopId: string | null;
  active: boolean;
  mustChangePassword: boolean;
  tracks: Account[];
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

  // The generated types do not know the newer "tracks" column yet.
  const { data, error } = await (supabase as unknown as SupabaseClient)
    .from("profiles")
    .select("id, full_name, email, shop_id, active, must_change_password, tracks")
    .in("id", ids)
    .order("full_name")
    .limit(500);
  if (error) throw new Error(error.message);
  type Row = {
    id: string;
    full_name: string;
    email: string;
    shop_id: string | null;
    active: boolean;
    must_change_password: boolean;
    tracks: unknown;
  };
  return ((data ?? []) as Row[]).map((p) => ({
    id: p.id,
    fullName: p.full_name,
    email: p.email,
    shopId: p.shop_id,
    active: p.active,
    mustChangePassword: p.must_change_password,
    tracks: parseTracks(p.tracks),
  }));
}

export const workersQueryOptions = queryOptions({ queryKey: ["workers"], queryFn: fetchWorkers });

export type PendingStaff = { id: string; fullName: string; email: string; createdAt: string };

/** New sign-ups waiting for the owner. Owner only: the database shows nobody else these rows. */
export async function fetchPendingStaff(): Promise<PendingStaff[]> {
  const db = supabase as unknown as SupabaseClient;
  const { data, error } = await db
    .from("profiles")
    .select("id, full_name, email, created_at")
    .eq("pending", true)
    .order("created_at")
    .limit(100);
  if (error) throw new Error(error.message);
  return (
    (data ?? []) as { id: string; full_name: string; email: string; created_at: string }[]
  ).map((p) => ({ id: p.id, fullName: p.full_name, email: p.email, createdAt: p.created_at }));
}

export const pendingStaffQueryOptions = queryOptions({
  queryKey: ["pending-staff"],
  queryFn: fetchPendingStaff,
  staleTime: 30_000,
});
