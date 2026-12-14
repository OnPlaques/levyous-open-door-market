import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { dayFlags, summariseDay } from "@/lib/daily-record";
import { formatKsh } from "@/lib/money";
import { fetchRecords } from "@/data/records";

export type ActivityItem = {
  id: string;
  at: string;
  who: string;
  text: string;
  tone: "record" | "price" | "team" | "flag" | "other";
};

type Details = Record<string, unknown>;

const SECTION_NAMES: Record<string, string> = {
  wholesale: "Wholesale",
  school: "School items",
  household: "Household items",
  agri: "Farm supplies",
  spares: "Spare parts",
};

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function num(v: unknown): number {
  return typeof v === "number" ? v : Number(v) || 0;
}

function niceDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-KE", { weekday: "short", day: "numeric", month: "short" });
}

/** Turns one row of the activity log into a plain sentence the owner can read. */
function describe(
  action: string,
  d: Details,
  shop: (id: unknown) => string,
): { text: string; tone: ActivityItem["tone"] } {
  const where = shop(d["shop_id"]);
  const day = str(d["date"]) ? niceDate(str(d["date"])) : "";
  switch (action) {
    case "record.submitted":
      return {
        text: `closed the day${where ? ` at ${where}` : ""}${day ? ` (${day})` : ""}. Cash ${formatKsh(num(d["closing_cash"]))}, float ${formatKsh(num(d["closing_float"]))}, till ${formatKsh(num(d["closing_till"]))}.`,
        tone: "record",
      };
    case "record.started":
      return {
        text: `started the daily record${where ? ` for ${where}` : ""}${day ? ` (${day})` : ""}.`,
        tone: "record",
      };
    case "record.unlocked":
      return {
        text: `unlocked a closed day${where ? ` at ${where}` : ""}${day ? ` (${day})` : ""} so it can be corrected.`,
        tone: "record",
      };
    case "record.closing_changed":
      return {
        text: `changed the closing amounts${where ? ` at ${where}` : ""}${day ? ` (${day})` : ""}.`,
        tone: "record",
      };
    case "catalogue.published": {
      const name = SECTION_NAMES[str(d["section"])] ?? "a product list";
      const bits = [
        num(d["added"]) ? `${num(d["added"])} added` : "",
        num(d["changed"]) ? `${num(d["changed"])} changed` : "",
        num(d["removed"]) ? `${num(d["removed"])} removed` : "",
      ].filter(Boolean);
      return {
        text: `published ${name} to the website${bits.length ? ` (${bits.join(", ")})` : ""}.`,
        tone: "price",
      };
    }
    case "shop.created":
      return {
        text: `added a new shop${str(d["name"]) ? `, ${str(d["name"])}` : ""}.`,
        tone: "team",
      };
    case "shop.deleted":
      return {
        text: `deleted a shop${str(d["name"]) ? `, ${str(d["name"])}` : ""}.`,
        tone: "team",
      };
    case "unlock.requested":
      return {
        text: `sent a note asking to open a blocked workspace${where ? ` (${where})` : ""}.`,
        tone: "flag",
      };
    case "unlock.approved":
      return { text: `opened a blocked workspace${where ? ` (${where})` : ""}.`, tone: "team" };
    case "unlock.rejected":
      return { text: `kept a workspace blocked${where ? ` (${where})` : ""}.`, tone: "team" };
    case "funds.sent":
      return {
        text: `sent ${formatKsh(num(d["amount"]))} to the owner${where ? ` from ${where}` : ""}.`,
        tone: "record",
      };
    case "funds.confirmed":
      return {
        text: `confirmed receiving ${formatKsh(num(d["amount"]))}${where ? ` from ${where}` : ""}.`,
        tone: "record",
      };
    case "funds.rejected":
      return {
        text: `said ${formatKsh(num(d["amount"]))}${where ? ` from ${where}` : ""} was not received.`,
        tone: "flag",
      };
    case "shop.updated":
      return { text: "updated shop details.", tone: "team" };
    case "worker.created":
      return { text: "added a new worker.", tone: "team" };
    case "worker.updated":
      return { text: "updated a worker.", tone: "team" };
    case "worker.approved":
      return { text: "approved a new staff account.", tone: "team" };
    case "worker.rejected":
      return { text: "turned down a staff sign-up.", tone: "team" };
    case "worker.password_reset":
      return { text: "reset a worker's password.", tone: "team" };
    default: {
      if (action.startsWith("stock_purchases.")) {
        return {
          text: `${action.split(".")[1]} a stock purchase${where ? ` at ${where}` : ""} on a reopened day.`,
          tone: "record",
        };
      }
      if (action.startsWith("transfers.")) {
        return {
          text: `${action.split(".")[1]} a transfer${where ? ` at ${where}` : ""} on a reopened day.`,
          tone: "record",
        };
      }
      return { text: action.replace(/[._]/g, " ") + ".", tone: "other" };
    }
  }
}

export async function fetchActivity(): Promise<ActivityItem[]> {
  const [logRes, recRes, shopRes] = await Promise.all([
    supabase
      .from("audit_log")
      .select("id, actor_id, action, details, created_at")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("daily_records")
      .select("id, shop_id, record_date, created_by, created_at")
      .order("created_at", { ascending: false })
      .limit(60),
    supabase.from("shops").select("id, name").limit(20),
  ]);
  if (logRes.error) throw new Error(logRes.error.message);
  const shops = new Map((shopRes.data ?? []).map((s) => [s.id, s.name]));
  const shop = (id: unknown) => (typeof id === "string" ? (shops.get(id) ?? "") : "");

  const logs = logRes.data ?? [];
  const records = recRes.data ?? [];
  const ids = [
    ...new Set(
      [...logs.map((l) => l.actor_id), ...records.map((r) => r.created_by)].filter(
        (x): x is string => typeof x === "string",
      ),
    ),
  ];
  const names = new Map<string, string>();
  if (ids.length) {
    const { data } = await supabase.from("profiles").select("id, full_name").in("id", ids);
    for (const p of data ?? []) names.set(p.id, p.full_name);
  }
  const who = (id: string | null) => (id ? (names.get(id) ?? "The owner") : "The system");

  // A "started" line only for days that have no log lines of their own to avoid noise.
  const items: ActivityItem[] = logs.map((l) => {
    const { text, tone } = describe(l.action, (l.details ?? {}) as Details, shop);
    return { id: `l-${l.id}`, at: l.created_at, who: who(l.actor_id), text, tone };
  });
  for (const r of records) {
    const { text, tone } = describe(
      "record.started",
      { shop_id: r.shop_id, date: r.record_date },
      shop,
    );
    items.push({ id: `r-${r.id}`, at: r.created_at, who: who(r.created_by), text, tone });
  }
  // Days that closed with something odd, such as lower figures with no stock bought or money sent.
  try {
    const to = new Date().toISOString().slice(0, 10);
    const from = new Date(Date.now() - 14 * 86400e3).toISOString().slice(0, 10);
    const recent = await fetchRecords({ shopId: null, from, to });
    for (const r of recent) {
      if (r.status !== "submitted" || !r.submittedAt) continue;
      const summary = summariseDay({
        opening: r.opening,
        closing: r.closing,
        purchases: r.purchases,
        transfers: r.transfers,
        ownerSends: r.ownerSends
          .filter((s) => s.status !== "rejected")
          .map((s) => ({ amount: s.amount, paidFrom: s.source })),
      });
      for (const flag of dayFlags(summary)) {
        items.push({
          id: `f-${r.id}-${flag.slice(0, 12)}`,
          at: r.submittedAt,
          who: shop(r.shopId) || "A shop",
          text: `(${niceDate(r.date)}): ${flag}`,
          tone: "flag",
        });
      }
    }
  } catch {
    // The rest of the activity still shows if the records cannot be read.
  }
  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 250);
}

export const activityQueryOptions = queryOptions({
  queryKey: ["activity"],
  queryFn: fetchActivity,
  staleTime: 30_000,
});
