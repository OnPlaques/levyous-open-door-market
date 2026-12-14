// Server-only worker actions. They run on the server with the service key, which
// never reaches the browser. Every action first checks that the caller is the admin.
import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

export type ActionResult = { ok: true } | { ok: false; error: string };

const fail = (error: string): ActionResult => ({ ok: false, error });

const password = z.string().min(8).max(72);
const fullName = z.string().trim().min(1).max(120);
const uuid = z.string().uuid();

async function isAdmin(supabase: SupabaseClient<Database>, userId: string): Promise<boolean> {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  return data === true;
}

async function loadAdminClient() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

type Admin = Awaited<ReturnType<typeof loadAdminClient>>;

/** Only worker accounts can be changed here, never the owner's. */
async function isWorker(admin: Admin, userId: string): Promise<boolean> {
  const { data } = await admin.from("user_roles").select("role").eq("user_id", userId);
  const roles = (data ?? []).map((r) => r.role);
  return roles.includes("worker") && !roles.includes("admin");
}

function passwordProblem(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("weak") || m.includes("pwned") || m.includes("easy")) {
    return "That password is too easy to guess. Please choose another one.";
  }
  return "We could not set that password. Please try another one.";
}

const NOT_ALLOWED = "Only the owner can do this.";

const tracks = z
  .array(z.enum(["cash", "float", "till"]))
  .min(1)
  .max(3);

export const createWorker = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        fullName,
        email: z.string().trim().toLowerCase().email().max(255),
        tempPassword: password,
        shopId: uuid,
        tracks,
      })
      .parse(input),
  )
  .handler(async ({ data, context }): Promise<ActionResult> => {
    if (!(await isAdmin(context.supabase, context.userId))) return fail(NOT_ALLOWED);
    const admin = await loadAdminClient();

    const { data: shop } = await admin
      .from("shops")
      .select("id")
      .eq("id", data.shopId)
      .maybeSingle();
    if (!shop) return fail("Please choose a shop.");

    const created = await admin.auth.admin.createUser({
      email: data.email,
      password: data.tempPassword,
      email_confirm: true,
    });
    if (created.error || !created.data.user) {
      const m = (created.error?.message ?? "").toLowerCase();
      if (m.includes("already")) return fail("Someone already uses that email address.");
      if (m.includes("password")) return fail(passwordProblem(m));
      return fail("We could not create the worker. Please try again.");
    }
    const userId = created.data.user.id;

    const profile = await (admin as unknown as import("@supabase/supabase-js").SupabaseClient)
      .from("profiles")
      .insert({
        id: userId,
        full_name: data.fullName,
        email: data.email,
        shop_id: data.shopId,
        tracks: data.tracks,
        active: true,
        must_change_password: false,
      });
    const role = profile.error
      ? profile
      : await admin.from("user_roles").insert({ user_id: userId, role: "worker" });
    if (profile.error || role.error) {
      await admin.auth.admin.deleteUser(userId);
      return fail("We could not create the worker. Please try again.");
    }

    await admin.from("audit_log").insert({
      actor_id: context.userId,
      action: "worker.created",
      details: { worker_id: userId, full_name: data.fullName, shop_id: data.shopId },
    });
    return { ok: true };
  });

export const updateWorker = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ workerId: uuid, fullName, shopId: uuid, tracks }).parse(input),
  )
  .handler(async ({ data, context }): Promise<ActionResult> => {
    if (!(await isAdmin(context.supabase, context.userId))) return fail(NOT_ALLOWED);
    const admin = await loadAdminClient();
    if (!(await isWorker(admin, data.workerId))) return fail("That worker was not found.");

    const { error } = await (admin as unknown as import("@supabase/supabase-js").SupabaseClient)
      .from("profiles")
      .update({ full_name: data.fullName, shop_id: data.shopId, tracks: data.tracks })
      .eq("id", data.workerId);
    if (error) return fail("We could not save the changes. Please try again.");

    await admin.from("audit_log").insert({
      actor_id: context.userId,
      action: "worker.updated",
      details: { worker_id: data.workerId, full_name: data.fullName, shop_id: data.shopId },
    });
    return { ok: true };
  });

export const resetWorkerPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ workerId: uuid, tempPassword: password }).parse(input),
  )
  .handler(async ({ data, context }): Promise<ActionResult> => {
    if (!(await isAdmin(context.supabase, context.userId))) return fail(NOT_ALLOWED);
    const admin = await loadAdminClient();
    if (!(await isWorker(admin, data.workerId))) return fail("That worker was not found.");

    const updated = await admin.auth.admin.updateUserById(data.workerId, {
      password: data.tempPassword,
    });
    if (updated.error) return fail(passwordProblem(updated.error.message));

    const { error } = await admin
      .from("profiles")
      .update({ must_change_password: false })
      .eq("id", data.workerId);
    if (error) return fail("We could not finish the reset. Please try again.");

    await admin.from("audit_log").insert({
      actor_id: context.userId,
      action: "worker.password_reset",
      details: { worker_id: data.workerId },
    });
    return { ok: true };
  });

export const setWorkerActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ workerId: uuid, active: z.boolean() }).parse(input),
  )
  .handler(async ({ data, context }): Promise<ActionResult> => {
    if (!(await isAdmin(context.supabase, context.userId))) return fail(NOT_ALLOWED);
    const admin = await loadAdminClient();
    if (!(await isWorker(admin, data.workerId))) return fail("That worker was not found.");

    // Blocks (or allows) sign-in itself, on top of the flag the app checks.
    const banned = await admin.auth.admin.updateUserById(data.workerId, {
      ban_duration: data.active ? "none" : "876000h",
    });
    if (banned.error) return fail("We could not change the account. Please try again.");

    const { error } = await admin
      .from("profiles")
      .update({ active: data.active })
      .eq("id", data.workerId);
    if (error) return fail("We could not change the account. Please try again.");

    await admin.from("audit_log").insert({
      actor_id: context.userId,
      action: data.active ? "worker.enabled" : "worker.disabled",
      details: { worker_id: data.workerId },
    });
    return { ok: true };
  });

type PendingProfile = { id: string; full_name: string; pending: boolean };

async function pendingProfile(admin: Admin, userId: string): Promise<PendingProfile | null> {
  const db = admin as unknown as import("@supabase/supabase-js").SupabaseClient;
  const { data } = await db
    .from("profiles")
    .select("id, full_name, pending")
    .eq("id", userId)
    .eq("pending", true)
    .maybeSingle();
  return (data as PendingProfile | null) ?? null;
}

/** The owner approves a new staff account and puts it in a shop. */
export const approveStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: uuid, shopId: uuid, tracks }).parse(input))
  .handler(async ({ data, context }): Promise<ActionResult> => {
    if (!(await isAdmin(context.supabase, context.userId))) return fail(NOT_ALLOWED);
    const admin = await loadAdminClient();
    const person = await pendingProfile(admin, data.userId);
    if (!person) return fail("That sign-up was not found.");
    const { data: shop } = await admin
      .from("shops")
      .select("id")
      .eq("id", data.shopId)
      .maybeSingle();
    if (!shop) return fail("Please choose a shop.");

    const role = await admin.from("user_roles").insert({ user_id: data.userId, role: "worker" });
    if (role.error) return fail("We could not approve the account. Please try again.");
    const db = admin as unknown as import("@supabase/supabase-js").SupabaseClient;
    const { error } = await db
      .from("profiles")
      .update({ shop_id: data.shopId, tracks: data.tracks, active: true, pending: false })
      .eq("id", data.userId);
    if (error) {
      await admin.from("user_roles").delete().eq("user_id", data.userId);
      return fail("We could not approve the account. Please try again.");
    }
    await admin.from("audit_log").insert({
      actor_id: context.userId,
      action: "worker.approved",
      details: { worker_id: data.userId, full_name: person.full_name, shop_id: data.shopId },
    });
    return { ok: true };
  });

/** The owner turns down a sign-up. The account is deleted. */
export const rejectStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: uuid }).parse(input))
  .handler(async ({ data, context }): Promise<ActionResult> => {
    if (!(await isAdmin(context.supabase, context.userId))) return fail(NOT_ALLOWED);
    const admin = await loadAdminClient();
    const person = await pendingProfile(admin, data.userId);
    if (!person) return fail("That sign-up was not found.");
    const removed = await admin.auth.admin.deleteUser(data.userId);
    if (removed.error) return fail("We could not remove the sign-up. Please try again.");
    await admin.from("audit_log").insert({
      actor_id: context.userId,
      action: "worker.rejected",
      details: { full_name: person.full_name },
    });
    return { ok: true };
  });
