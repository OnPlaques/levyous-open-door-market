import { createFileRoute } from "@tanstack/react-router";

// Called by the database right after a worker does something. It only ever tells the owner about
// a real, recent, not-yet-sent event, so nobody can use it to send anything of their own.
export const Route = createFileRoute("/api/notify")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let eventId = "";
        try {
          const body = (await request.json()) as { event_id?: unknown };
          eventId = typeof body.event_id === "string" ? body.event_id : "";
        } catch {
          return new Response("Bad request", { status: 400 });
        }
        if (!/^[0-9a-f-]{36}$/i.test(eventId)) return new Response("Bad request", { status: 400 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { messageForEvent, pushToOwner } = await import("@/lib/push.server");
        const db = supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient;

        // Claim the event first, so it is sent once even if the database calls twice.
        const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
        const { data } = await db
          .from("activity_events")
          .update({ notified_at: new Date().toISOString() })
          .eq("id", eventId)
          .is("notified_at", null)
          .gte("created_at", since)
          .select("shop_id, actor_id, kind, body, url")
          .maybeSingle();
        if (!data) return new Response("Nothing to send", { status: 200 });

        const message = await messageForEvent(
          db,
          data as {
            shop_id: string | null;
            actor_id: string | null;
            kind: string;
            body: string;
            url: string;
          },
        );
        const sent = await pushToOwner(db, message);
        return Response.json({ sent });
      },
    },
  },
});
