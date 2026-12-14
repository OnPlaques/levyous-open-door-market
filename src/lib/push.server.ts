// Server only: sends notifications to the owner's phones. Uses the service key, which never
// reaches the browser.
import type { SupabaseClient } from "@supabase/supabase-js";

import { addDays, nairobiToday } from "@/lib/dates";
import {
  scanShops,
  withReviews,
  type ReviewedFlag,
  type ScanShop,
  type Verdict,
} from "@/lib/eagle-eye";
import { fetchRecordsWith } from "@/lib/record-rows";
import { generateVapidKeys, sendPush, type VapidKeys } from "@/lib/web-push";

export type PushMessage = {
  title: string;
  body: string;
  /** The screen to open when the notification is tapped. */
  url: string;
  /** Messages with the same tag replace each other instead of piling up. */
  tag: string;
};

const SUBJECT = "mailto:levyousfoodstore@gmail.com";

/** The website's notification keys. Made once, on first use, and kept private in the database. */
export async function loadVapid(db: SupabaseClient): Promise<VapidKeys> {
  const { data } = await db
    .from("push_config")
    .select("public_key, private_jwk")
    .eq("id", true)
    .maybeSingle();
  const row = data as { public_key: string | null; private_jwk: JsonWebKey | null } | null;
  if (row?.public_key && row.private_jwk) {
    return { publicKey: row.public_key, privateJwk: row.private_jwk };
  }
  const keys = await generateVapidKeys();
  // Only the first writer wins, so two requests at once cannot end up with different keys.
  await db
    .from("push_config")
    .update({ public_key: keys.publicKey, private_jwk: keys.privateJwk })
    .eq("id", true)
    .is("public_key", null);
  const again = await db
    .from("push_config")
    .select("public_key, private_jwk")
    .eq("id", true)
    .maybeSingle();
  const saved = again.data as { public_key: string | null; private_jwk: JsonWebKey | null } | null;
  if (saved?.public_key && saved.private_jwk) {
    return { publicKey: saved.public_key, privateJwk: saved.private_jwk };
  }
  throw new Error("Notification keys could not be saved.");
}

type Subscription = { id: string; endpoint: string; p256dh: string; auth: string };

async function ownerPhones(db: SupabaseClient): Promise<Subscription[]> {
  const { data: roles } = await db.from("user_roles").select("user_id").eq("role", "admin");
  const ids = ((roles ?? []) as { user_id: string }[]).map((r) => r.user_id);
  if (ids.length === 0) return [];
  const { data } = await db
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .in("user_id", ids)
    .limit(50);
  return (data ?? []) as Subscription[];
}

/** Sends to every phone the owner has turned notifications on for. Returns how many got it. */
export async function pushToOwner(db: SupabaseClient, message: PushMessage): Promise<number> {
  const [keys, phones] = await Promise.all([loadVapid(db), ownerPhones(db)]);
  if (phones.length === 0) return 0;
  const payload = JSON.stringify({
    ...message,
    icon: "/favicon-192.png",
    badge: "/favicon-32.png",
  });
  let delivered = 0;
  const gone: string[] = [];
  await Promise.all(
    phones.map(async (phone) => {
      try {
        const result = await sendPush(phone, payload, keys, SUBJECT);
        if (result.ok) delivered += 1;
        if (result.gone) gone.push(phone.id);
      } catch {
        // One phone failing must not stop the others.
      }
    }),
  );
  if (gone.length > 0) await db.from("push_subscriptions").delete().in("id", gone);
  return delivered;
}

export const firstNameOf = (full: string): string => full.trim().split(/\s+/)[0] ?? "";

/** The shop and worker for one logged event, turned into a notification. */
export async function messageForEvent(
  db: SupabaseClient,
  event: {
    shop_id: string | null;
    actor_id: string | null;
    kind: string;
    body: string;
    url: string;
  },
): Promise<PushMessage> {
  const [shop, actor] = await Promise.all([
    event.shop_id
      ? db.from("shops").select("name").eq("id", event.shop_id).maybeSingle()
      : Promise.resolve({ data: null }),
    event.actor_id
      ? db.from("profiles").select("full_name").eq("id", event.actor_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const shopName = (shop.data as { name?: string } | null)?.name ?? "";
  const who = firstNameOf((actor.data as { full_name?: string } | null)?.full_name ?? "");
  const title =
    event.kind === "signup"
      ? "New staff sign-up"
      : [shopName, who].filter(Boolean).join(" · ") || "New activity";
  return {
    title,
    body: event.body,
    url: event.url || "/app/activity",
    tag: `${event.shop_id ?? "all"}-${event.kind}`,
  };
}

const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 } as const;

/** Eagle's Eye as it stands tonight: open flags only, worst first. */
export async function eagleEyeTonight(db: SupabaseClient): Promise<{
  flags: ReviewedFlag[];
  shopNames: Record<string, string>;
}> {
  const to = nairobiToday();
  const from = addDays(to, -30);
  const [records, shopRes, reviewRes] = await Promise.all([
    fetchRecordsWith(db, { shopId: null, from, to }),
    db.from("shops").select("id, name, created_at").limit(50),
    db.from("eagle_eye_reviews").select("flag_key, verdict").limit(5000),
  ]);
  const rows = (shopRes.data ?? []) as { id: string; name: string; created_at: string }[];
  const shops: ScanShop[] = rows.map((s) => ({
    id: s.id,
    createdOn: s.created_at ? nairobiToday(new Date(s.created_at)) : null,
  }));
  const reviews = new Map<string, Verdict>();
  for (const r of (reviewRes.data ?? []) as { flag_key: string; verdict: string }[]) {
    if (r.verdict === "normal" || r.verdict === "wrong") reviews.set(r.flag_key, r.verdict);
  }
  const flags = withReviews(scanShops({ records, shops, today: to, from }), reviews)
    .filter((f) => f.verdict === null)
    .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  return { flags, shopNames: Object.fromEntries(rows.map((s) => [s.id, s.name])) };
}

export function digestMessage(
  flags: readonly ReviewedFlag[],
  shopNames: Record<string, string>,
): PushMessage {
  if (flags.length === 0) {
    return {
      title: "Eagle's Eye · tonight",
      body: "All clear. Nothing needs your attention.",
      url: "/app/eagle-eye",
      tag: "eagle-eye-digest",
    };
  }
  const high = flags.filter((f) => f.severity === "high").length;
  const lead = flags
    .slice(0, 2)
    .map((f) => `${shopNames[f.shopId] ?? "A shop"}: ${f.title}`)
    .join(" · ");
  return {
    title: `Eagle's Eye · ${flags.length} to check${high > 0 ? ` (${high} urgent)` : ""}`,
    body: lead,
    url: "/app/eagle-eye",
    tag: "eagle-eye-digest",
  };
}
