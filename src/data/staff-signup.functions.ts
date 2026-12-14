// Staff create their own account here. It waits for the owner to approve it before it can be used.
// Runs on the server with the service key, which never reaches the browser.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type SignUpResult = { ok: true } | { ok: false; error: string };

const MAX_WAITING = 30;

const input = z.object({
  fullName: z.string().trim().min(2, "Enter your full names.").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email.").max(255),
  password: z.string().min(8, "The password must have at least 8 characters.").max(72),
  confirm: z.string().max(72),
  // A hidden field real people never fill in; bots do.
  website: z.string().max(0).optional(),
});

export const signUpStaff = createServerFn({ method: "POST" })
  .inputValidator((raw: unknown) => input.parse(raw))
  .handler(async ({ data }): Promise<SignUpResult> => {
    if (data.password !== data.confirm)
      return { ok: false, error: "The two passwords do not match." };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const admin = supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient;

    const { count } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("pending", true);
    if ((count ?? 0) >= MAX_WAITING) {
      return { ok: false, error: "Too many accounts are waiting. Please ask the owner." };
    }

    const created = await admin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
    });
    if (created.error || !created.data.user) {
      const m = (created.error?.message ?? "").toLowerCase();
      if (m.includes("already")) return { ok: false, error: "That email already has an account." };
      if (
        m.includes("weak") ||
        m.includes("pwned") ||
        m.includes("easy") ||
        m.includes("password")
      ) {
        return {
          ok: false,
          error: "That password is too easy to guess. Please choose another one.",
        };
      }
      return { ok: false, error: "We could not create the account. Please try again." };
    }

    const userId = created.data.user.id;
    // No role and no shop yet: the owner decides both when approving.
    const profile = await admin.from("profiles").insert({
      id: userId,
      full_name: data.fullName,
      email: data.email,
      shop_id: null,
      active: false,
      pending: true,
      must_change_password: false,
    });
    if (profile.error) {
      await admin.auth.admin.deleteUser(userId);
      return { ok: false, error: "We could not create the account. Please try again." };
    }
    return { ok: true };
  });
