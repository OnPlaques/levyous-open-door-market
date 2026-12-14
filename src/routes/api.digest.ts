import { createFileRoute } from "@tanstack/react-router";

// Called by the database each night. It sends at most once a day, so repeat calls do nothing.
export const Route = createFileRoute("/api/digest")({
  server: {
    handlers: {
      POST: async () => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { digestMessage, eagleEyeTonight, pushToOwner } = await import("@/lib/push.server");
        const { nairobiToday } = await import("@/lib/dates");
        const db = supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient;

        const today = nairobiToday();
        const { data } = await db
          .from("push_config")
          .update({ digest_sent_on: today })
          .eq("id", true)
          .or(`digest_sent_on.is.null,digest_sent_on.lt.${today}`)
          .select("id")
          .maybeSingle();
        if (!data) return new Response("Already sent today", { status: 200 });

        const { flags, shopNames } = await eagleEyeTonight(db);
        const sent = await pushToOwner(db, digestMessage(flags, shopNames));
        return Response.json({ sent, flags: flags.length });
      },
    },
  },
});
