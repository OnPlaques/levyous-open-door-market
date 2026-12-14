import type { SupabaseClient } from "@supabase/supabase-js";
import { queryOptions, useQuery } from "@tanstack/react-query";

import { parseTracks, type Account } from "@/lib/daily-record";
import { supabase } from "@/integrations/supabase/client";

export type Role = "admin" | "worker";

export type Me = {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  shopId: string | null;
  shopName: string | null;
  mustChangePassword: boolean;
  /** A new sign-up that the owner has not approved yet. */
  pending: boolean;
  /** The balances this person records each day. */
  tracks: Account[];
};

/** The signed-in person, or null when the account is missing or turned off. */
export async function fetchMe(): Promise<Me | null> {
  const { data: auth } = await supabase.auth.getSession();
  const user = auth.session?.user;
  if (!user) return null;

  const [profileRes, rolesRes, pendingRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, shop_id, active, must_change_password")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    // The generated types do not know the newer "pending" column yet.
    (supabase as unknown as SupabaseClient)
      .from("profiles")
      .select("pending, tracks")
      .eq("id", user.id)
      .maybeSingle(),
  ]);
  if (profileRes.error) throw new Error(profileRes.error.message);
  if (rolesRes.error) throw new Error(rolesRes.error.message);

  const profile = profileRes.data;
  if (profile && (pendingRes.data as { pending?: boolean } | null)?.pending) {
    return {
      id: profile.id,
      fullName: profile.full_name,
      email: profile.email,
      role: "worker",
      shopId: null,
      shopName: null,
      mustChangePassword: false,
      pending: true,
      tracks: parseTracks(null),
    };
  }
  const roles = (rolesRes.data ?? []).map((r) => r.role);
  if (!profile || !profile.active || roles.length === 0) return null;

  let shopName: string | null = null;
  if (profile.shop_id) {
    const { data: shop } = await supabase
      .from("shops")
      .select("name")
      .eq("id", profile.shop_id)
      .maybeSingle();
    shopName = shop?.name ?? null;
  }

  return {
    id: profile.id,
    fullName: profile.full_name,
    email: profile.email,
    role: roles.includes("admin") ? "admin" : "worker",
    shopId: profile.shop_id,
    shopName,
    mustChangePassword: profile.must_change_password,
    pending: false,
    tracks: parseTracks((pendingRes.data as { tracks?: unknown } | null)?.tracks),
  };
}

export const meQueryOptions = queryOptions({
  queryKey: ["me"],
  queryFn: fetchMe,
  staleTime: 60_000,
});

/** For screens inside the signed-in area, where the person is always known. */
export function useMe(): Me {
  const { data } = useQuery(meQueryOptions);
  if (!data) throw new Error("Not signed in");
  return data;
}

/**
 * Reads the saved sign-in on this device (no network trip), so moving between tabs is instant.
 * The database still checks every request, so this only decides which screen to show.
 */
export async function hasSession(): Promise<boolean> {
  const { data } = await supabase.auth.getSession();
  return Boolean(data.session);
}

/** Returns a plain-English problem, or null when sign-in worked. */
export async function signIn(email: string, password: string): Promise<string | null> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (!error) return null;
  const message = error.message.toLowerCase();
  if (message.includes("banned")) {
    return "This account has been turned off. Please ask the owner.";
  }
  if (message.includes("api key") || message.includes("apikey")) {
    return "The website is not connected to its database correctly. Please tell the developer (the API key is wrong).";
  }
  if (message.includes("invalid")) return "Wrong email or password. Please try again.";
  return "We could not sign you in. Check your connection and try again.";
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

/** Returns a plain-English problem, or null when the password was changed. */
export async function changeOwnPassword(current: string, next: string): Promise<string | null> {
  const { error } = await supabase.auth.updateUser({ password: next, current_password: current });
  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("current password") || message.includes("invalid")) {
      return "The current password is not correct.";
    }
    if (message.includes("different") || message.includes("same")) {
      return "The new password must be different from the old one.";
    }
    if (message.includes("weak") || message.includes("pwned") || message.includes("easy")) {
      return "That password is too easy to guess. Please choose another one.";
    }
    return "We could not change the password. Please try again.";
  }
  const { error: flagError } = await supabase.rpc("complete_password_change");
  if (flagError) return "Password changed, but we could not finish. Please sign in again.";
  return null;
}

export async function updateOwnName(id: string, fullName: string): Promise<string | null> {
  const { error } = await supabase.from("profiles").update({ full_name: fullName }).eq("id", id);
  return error ? "We could not save your name. Please try again." : null;
}

/** Tells the app when someone signs in or out. Returns a function that stops listening. */
export function onIdentityChange(callback: (signedOut: boolean) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((event) => {
    if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
    callback(event === "SIGNED_OUT");
  });
  return () => data.subscription.unsubscribe();
}

/** Who is signed in on this device, without a network trip. Shape matches getUser(). */
export async function localAuth(): Promise<{ user: { id: string } | null }> {
  const { data } = await supabase.auth.getSession();
  return { user: data.session?.user ?? null };
}
