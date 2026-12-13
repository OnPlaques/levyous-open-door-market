// Missed-day blocks, unlock notes, and money sent to the owner.
import { queryOptions } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import type { Account } from "@/lib/daily-record";

// These tables are newer than the generated database types, so they are read without them.
const db = supabase as unknown as SupabaseClient;

export const MIN_NOTE_WORDS = 300;

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export type UnlockRequest = {
  id: string;
  shopId: string;
  requestedBy: string;
  weekStart: string;
  note: string;
  status: "pending" | "approved" | "rejected";
  adminReply: string;
  createdAt: string;
};

type UnlockRow = {
  id: string;
  shop_id: string;
  requested_by: string;
  week_start: string;
  note: string;
  status: string;
  admin_reply: string;
  created_at: string;
};

const UNLOCK_SELECT =
  "id, shop_id, requested_by, week_start, note, status, admin_reply, created_at";

function toUnlock(r: UnlockRow): UnlockRequest {
  return {
    id: r.id,
    shopId: r.shop_id,
    requestedBy: r.requested_by,
    weekStart: r.week_start,
    note: r.note,
    status: r.status === "approved" ? "approved" : r.status === "rejected" ? "rejected" : "pending",
    adminReply: r.admin_reply,
    createdAt: r.created_at,
  };
}

export type WorkspaceStatus = {
  blocked: boolean;
  missedDays: number;
  latest: UnlockRequest | null;
};

/** A worker's workspace state. If the database is not ready yet, nobody is blocked. */
export async function fetchWorkspaceStatus(shopId: string): Promise<WorkspaceStatus> {
  const [blocked, missed, latest] = await Promise.all([
    db.rpc("workspace_blocked", { _shop: shopId }),
    db.rpc("missed_days_this_week", { _shop: shopId }),
    db
      .from("unlock_requests")
      .select(UNLOCK_SELECT)
      .eq("shop_id", shopId)
      .order("created_at", { ascending: false })
      .limit(1),
  ]);
  const rows = (latest.data ?? []) as UnlockRow[];
  return {
    blocked: blocked.error ? false : blocked.data === true,
    missedDays: missed.error ? 0 : Number(missed.data ?? 0),
    latest: rows[0] ? toUnlock(rows[0]) : null,
  };
}

export const workspaceQueryOptions = (shopId: string) =>
  queryOptions({
    queryKey: ["workspace", shopId],
    queryFn: () => fetchWorkspaceStatus(shopId),
    staleTime: 15_000,
  });

export async function sendUnlockNote(shopId: string, note: string): Promise<string | null> {
  if (countWords(note) < MIN_NOTE_WORDS) {
    return `Write at least ${MIN_NOTE_WORDS} words. You have ${countWords(note)}.`;
  }
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return "Please sign in again.";
  const { error } = await db
    .from("unlock_requests")
    .insert({ shop_id: shopId, requested_by: auth.user.id, note: note.trim() });
  if (error) {
    if (error.message.includes("NOTE_ALREADY_WAITING")) {
      return "Your note is already waiting for the owner.";
    }
    if (error.message.includes("NOTE_TOO_SHORT")) {
      return `Write at least ${MIN_NOTE_WORDS} words.`;
    }
    return "We could not send the note. Please try again.";
  }
  return null;
}

export type UnlockRow2 = UnlockRequest & { workerName: string; shopName: string };

/** Owner only. Newest first. */
export async function fetchUnlockRequests(): Promise<UnlockRow2[]> {
  const { data, error } = await db
    .from("unlock_requests")
    .select(UNLOCK_SELECT)
    .order("created_at", { ascending: false })
    .limit(60);
  if (error) throw new Error(error.message);
  const rows = ((data ?? []) as UnlockRow[]).map(toUnlock);
  const names = await nameLookup(
    rows.map((r) => r.requestedBy),
    rows.map((r) => r.shopId),
  );
  return rows.map((r) => ({
    ...r,
    workerName: names.people.get(r.requestedBy) ?? "A worker",
    shopName: names.shops.get(r.shopId) ?? "a shop",
  }));
}

export async function decideUnlock(
  id: string,
  status: "approved" | "rejected",
  reply: string,
): Promise<string | null> {
  const { error } = await db
    .from("unlock_requests")
    .update({ status, admin_reply: reply.trim() })
    .eq("id", id);
  return error ? "We could not save your decision. Please try again." : null;
}

async function nameLookup(personIds: string[], shopIds: string[]) {
  const people = new Map<string, string>();
  const shops = new Map<string, string>();
  const ids = [...new Set(personIds.filter(Boolean))];
  const shopList = [...new Set(shopIds.filter(Boolean))];
  const [p, s] = await Promise.all([
    ids.length ? supabase.from("profiles").select("id, full_name").in("id", ids) : null,
    shopList.length ? supabase.from("shops").select("id, name").in("id", shopList) : null,
  ]);
  for (const row of p?.data ?? []) people.set(row.id, row.full_name);
  for (const row of s?.data ?? []) shops.set(row.id, row.name);
  return { people, shops };
}

// ---------------------------------------------------------------- money sent to the owner

export async function addOwnerSend(
  record: { id: string; shopId: string },
  input: { amount: number; source: Account; method: string; note: string },
): Promise<string | null> {
  const { data: auth } = await supabase.auth.getUser();
  const { error } = await db.from("owner_transfers").insert({
    daily_record_id: record.id,
    shop_id: record.shopId,
    amount: input.amount,
    source: input.source,
    method: input.method,
    note: input.note,
    created_by: auth.user?.id ?? null,
  });
  return error ? "We could not save it. Please try again." : null;
}

export async function deleteOwnerSend(id: string): Promise<string | null> {
  const { error } = await db.from("owner_transfers").delete().eq("id", id);
  return error ? "We could not remove it. Please try again." : null;
}

export type SendRow = {
  id: string;
  shopName: string;
  workerName: string;
  amount: number;
  source: Account;
  method: string;
  note: string;
  status: "pending" | "confirmed" | "rejected";
  adminNote: string;
  createdAt: string;
};

/** Owner only. Newest first. */
export async function fetchOwnerSends(): Promise<SendRow[]> {
  const { data, error } = await db
    .from("owner_transfers")
    .select("id, shop_id, amount, source, method, note, status, admin_note, created_by, created_at")
    .order("created_at", { ascending: false })
    .limit(80);
  if (error) throw new Error(error.message);
  type R = {
    id: string;
    shop_id: string;
    amount: number;
    source: string;
    method: string;
    note: string;
    status: string;
    admin_note: string;
    created_by: string | null;
    created_at: string;
  };
  const rows = (data ?? []) as R[];
  const names = await nameLookup(
    rows.map((r) => r.created_by ?? ""),
    rows.map((r) => r.shop_id),
  );
  return rows.map((r) => ({
    id: r.id,
    shopName: names.shops.get(r.shop_id) ?? "a shop",
    workerName: (r.created_by && names.people.get(r.created_by)) || "A worker",
    amount: Number(r.amount),
    source: r.source === "float" ? "float" : r.source === "till" ? "till" : "cash",
    method: r.method,
    note: r.note,
    status:
      r.status === "confirmed" ? "confirmed" : r.status === "rejected" ? "rejected" : "pending",
    adminNote: r.admin_note,
    createdAt: r.created_at,
  }));
}

export async function decideOwnerSend(
  id: string,
  status: "confirmed" | "rejected",
  adminNote: string,
): Promise<string | null> {
  const { error } = await db
    .from("owner_transfers")
    .update({ status, admin_note: adminNote.trim() })
    .eq("id", id);
  return error ? "We could not save your decision. Please try again." : null;
}

export const approvalsQueryOptions = queryOptions({
  queryKey: ["approvals"],
  queryFn: async () => ({
    requests: await fetchUnlockRequests(),
    sends: await fetchOwnerSends(),
  }),
  staleTime: 15_000,
});
