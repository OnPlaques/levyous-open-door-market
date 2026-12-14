// Owner-only helpers for phone notifications.
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function owner(context: { supabase: { rpc: (...a: never[]) => unknown }; userId: string }) {
  const supabase = context.supabase as unknown as {
    rpc: (name: string, args: Record<string, unknown>) => Promise<{ data: unknown }>;
  };
  const { data } = await supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  return data === true;
}

async function adminDb() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient;
}

/** The public key a phone needs to subscribe. */
export const getPushKey = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ key: string | null }> => {
    if (!(await owner(context))) return { key: null };
    const { loadVapid } = await import("@/lib/push.server");
    return { key: (await loadVapid(await adminDb())).publicKey };
  });

/** Sends a test notification to the owner's phones, so they can see how it looks. */
export const sendTestPush = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ sent: number }> => {
    if (!(await owner(context))) return { sent: 0 };
    const { pushToOwner } = await import("@/lib/push.server");
    const sent = await pushToOwner(await adminDb(), {
      title: "Shop 2 · Sigito",
      body: "Closed the day. Cash KSh 5,200 · Float KSh 1,000 · Till KSh 8,400",
      url: "/app/activity",
      tag: "test",
    });
    return { sent };
  });
