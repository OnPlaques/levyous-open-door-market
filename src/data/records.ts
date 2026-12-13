// Daily records: one per shop per day, with its stock purchases and transfers.
import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Account, Balances } from "@/lib/daily-record";
import { nairobiToday } from "@/lib/dates";
import { prepareReceipt, receiptProblem } from "@/lib/receipt";

export type Purchase = {
  id: string;
  supplier: string;
  description: string;
  amount: number;
  paidFrom: Account;
  /** Optional photo or PDF of the receipt, kept privately in storage. */
  receiptPath: string | null;
};

export type OwnerSend = {
  id: string;
  amount: number;
  source: Account;
  method: string;
  note: string;
  status: "pending" | "confirmed" | "rejected";
  adminNote: string;
};

export type Transfer = { id: string; from: Account; to: Account; amount: number };

export type DailyRecord = {
  id: string;
  shopId: string;
  date: string;
  status: "open" | "submitted";
  opening: Balances;
  /** null until all three closing balances have been saved. */
  closing: Balances | null;
  submittedAt: string | null;
  unlockedAt: string | null;
  purchases: Purchase[];
  transfers: Transfer[];
  /** Money the worker sent to the owner, which the owner confirms. */
  ownerSends: OwnerSend[];
};

const SELECT =
  "id, shop_id, record_date, status, opening_cash, opening_float, opening_till, closing_cash, closing_float, closing_till, submitted_at, unlocked_at, stock_purchases(id, supplier, description, amount, paid_from, receipt_path, created_at), transfers(id, from_account, to_account, amount, created_at), owner_transfers(id, amount, source, method, note, status, admin_note, created_at)";

const account = (value: string): Account =>
  value === "float" ? "float" : value === "till" ? "till" : "cash";

type Row = {
  id: string;
  shop_id: string;
  record_date: string;
  status: string;
  opening_cash: number;
  opening_float: number;
  opening_till: number;
  closing_cash: number | null;
  closing_float: number | null;
  closing_till: number | null;
  submitted_at: string | null;
  unlocked_at: string | null;
  stock_purchases: {
    id: string;
    supplier: string;
    description: string;
    amount: number;
    paid_from: string;
    receipt_path: string | null;
    created_at: string;
  }[];
  transfers: {
    id: string;
    from_account: string;
    to_account: string;
    amount: number;
    created_at: string;
  }[];
  owner_transfers: {
    id: string;
    amount: number;
    source: string;
    method: string;
    note: string;
    status: string;
    admin_note: string;
    created_at: string;
  }[];
};

function toRecord(r: Row): DailyRecord {
  const closed = r.closing_cash !== null && r.closing_float !== null && r.closing_till !== null;
  const byTime = <T extends { created_at: string }>(a: T, b: T) =>
    a.created_at.localeCompare(b.created_at);
  return {
    id: r.id,
    shopId: r.shop_id,
    date: r.record_date,
    status: r.status === "submitted" ? "submitted" : "open",
    opening: {
      cash: Number(r.opening_cash),
      float: Number(r.opening_float),
      till: Number(r.opening_till),
    },
    closing: closed
      ? {
          cash: Number(r.closing_cash),
          float: Number(r.closing_float),
          till: Number(r.closing_till),
        }
      : null,
    submittedAt: r.submitted_at,
    unlockedAt: r.unlocked_at,
    purchases: [...r.stock_purchases].sort(byTime).map((p) => ({
      id: p.id,
      supplier: p.supplier,
      description: p.description,
      amount: Number(p.amount),
      paidFrom: account(p.paid_from),
      receiptPath: p.receipt_path ?? null,
    })),
    transfers: [...r.transfers].sort(byTime).map((t) => ({
      id: t.id,
      from: account(t.from_account),
      to: account(t.to_account),
      amount: Number(t.amount),
    })),
    ownerSends: [...(r.owner_transfers ?? [])].sort(byTime).map((s) => ({
      id: s.id,
      amount: Number(s.amount),
      source: account(s.source),
      method: s.method,
      note: s.note,
      status:
        s.status === "confirmed" ? "confirmed" : s.status === "rejected" ? "rejected" : "pending",
      adminNote: s.admin_note,
    })),
  };
}

export type RecordFilter = { shopId: string | null; from: string; to: string };

/** Newest day first. The database only returns shops the person may see. */
export async function fetchRecords(filter: RecordFilter): Promise<DailyRecord[]> {
  const PAGE = 500;
  const all: DailyRecord[] = [];
  for (let page = 0; page < 6; page += 1) {
    let query = supabase
      .from("daily_records")
      .select(SELECT)
      .gte("record_date", filter.from)
      .lte("record_date", filter.to)
      .order("record_date", { ascending: false })
      .order("id")
      .range(page * PAGE, page * PAGE + PAGE - 1);
    if (filter.shopId) query = query.eq("shop_id", filter.shopId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Row[];
    all.push(...rows.map(toRecord));
    if (rows.length < PAGE) break;
  }
  return all;
}

export const recordsQueryOptions = (filter: RecordFilter) =>
  queryOptions({
    queryKey: ["records", "list", filter.shopId, filter.from, filter.to],
    queryFn: () => fetchRecords(filter),
  });

export async function fetchRecord(id: string): Promise<DailyRecord | null> {
  const { data, error } = await supabase
    .from("daily_records")
    .select(SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toRecord(data as Row) : null;
}

export const recordQueryOptions = (id: string) =>
  queryOptions({ queryKey: ["records", "one", id], queryFn: () => fetchRecord(id) });

/**
 * The record a shop should be working on now: an unfinished day if there is
 * one (oldest first), otherwise today's record, otherwise null (not started).
 */
export async function fetchCurrentRecord(shopId: string): Promise<DailyRecord | null> {
  const open = await supabase
    .from("daily_records")
    .select(SELECT)
    .eq("shop_id", shopId)
    .eq("status", "open")
    .order("record_date")
    .limit(1);
  if (open.error) throw new Error(open.error.message);
  const first = open.data?.[0];
  if (first) return toRecord(first as Row);

  const today = await supabase
    .from("daily_records")
    .select(SELECT)
    .eq("shop_id", shopId)
    .eq("record_date", nairobiToday())
    .maybeSingle();
  if (today.error) throw new Error(today.error.message);
  return today.data ? toRecord(today.data as Row) : null;
}

export const currentRecordQueryOptions = (shopId: string) =>
  queryOptions({
    queryKey: ["records", "current", shopId],
    queryFn: () => fetchCurrentRecord(shopId),
  });

export type Result<T = undefined> = { ok: true; value: T } | { ok: false; error: string };

function problem(message: string, fallback: string): string {
  if (message.includes("EARLIER_DAY_OPEN")) {
    return "An earlier day for this shop is not submitted yet. Submit it first.";
  }
  if (message.includes("FUTURE_DATE")) return "That date has not come yet.";
  if (message.includes("NOT_ALLOWED")) return "You are not allowed to do this.";
  if (message.includes("ALREADY_SUBMITTED")) return "This day was already submitted.";
  if (message.includes("CLOSING_MISSING")) return "Enter the three closing balances first.";
  return fallback;
}

/** Starts the day's record (today unless the owner picks an earlier date). */
export async function startRecord(shopId: string, date?: string): Promise<Result<string>> {
  const { data, error } = await supabase.rpc("start_daily_record", {
    _shop_id: shopId,
    ...(date ? { _date: date } : {}),
  });
  if (error || !data) {
    return {
      ok: false,
      error: problem(error?.message ?? "", "We could not start the record. Please try again."),
    };
  }
  return { ok: true, value: data };
}

const SAVE_PROBLEM = "We could not save that. The day may already be submitted.";

/** Each of these returns a plain-English problem, or null when it worked. */
export type AddPurchaseResult = { error: string | null; warning: string | null };

/** Saves the purchase, then (if given) its receipt. A failed upload never loses the purchase. */
export async function addPurchase(
  record: Pick<DailyRecord, "id" | "shopId" | "date">,
  input: Omit<Purchase, "id" | "receiptPath">,
  receipt: File | null = null,
): Promise<AddPurchaseResult> {
  const { data: auth } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("stock_purchases")
    .insert({
      daily_record_id: record.id,
      supplier: input.supplier,
      description: input.description,
      amount: input.amount,
      paid_from: input.paidFrom,
      created_by: auth.user?.id ?? null,
    })
    .select("id")
    .single();
  if (error || !data) return { error: SAVE_PROBLEM, warning: null };
  if (!receipt) return { error: null, warning: null };
  const failed = await attachReceipt(record, data.id, receipt);
  return {
    error: null,
    warning: failed
      ? `The purchase was saved, but the receipt was not. ${failed} You can add it from the list.`
      : null,
  };
}

/** Uploads a receipt and links it to a purchase. Returns a plain-English problem, or null. */
export async function attachReceipt(
  record: Pick<DailyRecord, "shopId" | "date">,
  purchaseId: string,
  file: File,
): Promise<string | null> {
  const invalid = receiptProblem(file);
  if (invalid) return invalid;
  const prepared = await prepareReceipt(file);
  const path = `${record.shopId}/${record.date}/${purchaseId}-${Date.now()}.${prepared.extension}`;
  const upload = await supabase.storage
    .from("receipts")
    .upload(path, prepared.body, { contentType: prepared.contentType, upsert: false });
  if (upload.error)
    return "The receipt could not be uploaded. Check your connection and try again.";
  const { data, error } = await supabase
    .from("stock_purchases")
    .update({ receipt_path: path })
    .eq("id", purchaseId)
    .select("id");
  return error || !data?.length ? SAVE_PROBLEM : null;
}

/** A link that works for ten minutes. Receipts are private. */
export async function getReceiptUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from("receipts").createSignedUrl(path, 600);
  return error ? null : data.signedUrl;
}

export async function deletePurchase(id: string): Promise<string | null> {
  const { data, error } = await supabase.from("stock_purchases").delete().eq("id", id).select("id");
  return error || !data?.length ? SAVE_PROBLEM : null;
}

export async function addTransfer(
  recordId: string,
  input: Omit<Transfer, "id">,
): Promise<string | null> {
  const { data: auth } = await supabase.auth.getUser();
  const { error } = await supabase.from("transfers").insert({
    daily_record_id: recordId,
    from_account: input.from,
    to_account: input.to,
    amount: input.amount,
    created_by: auth.user?.id ?? null,
  });
  return error ? SAVE_PROBLEM : null;
}

export async function deleteTransfer(id: string): Promise<string | null> {
  const { data, error } = await supabase.from("transfers").delete().eq("id", id).select("id");
  return error || !data?.length ? SAVE_PROBLEM : null;
}

export async function saveClosing(recordId: string, closing: Balances): Promise<string | null> {
  const { data, error } = await supabase
    .from("daily_records")
    .update({
      closing_cash: closing.cash,
      closing_float: closing.float,
      closing_till: closing.till,
    })
    .eq("id", recordId)
    .select("id");
  return error || !data?.length ? SAVE_PROBLEM : null;
}

/** Locks the day. After this only the owner can open it again. */
export async function submitRecord(recordId: string): Promise<string | null> {
  const { error } = await supabase.rpc("submit_daily_record", { _record_id: recordId });
  return error ? problem(error.message, "We could not submit the day. Please try again.") : null;
}

/** Owner only: opens a submitted day again so it can be corrected. */
export async function unlockRecord(recordId: string): Promise<string | null> {
  const { error } = await supabase.rpc("unlock_daily_record", { _record_id: recordId });
  return error ? problem(error.message, "We could not unlock the day. Please try again.") : null;
}

export type Change = { id: string; at: string; by: string; what: string };

const CHANGE_LABEL: Record<string, string> = {
  "record.submitted": "Submitted the day",
  "record.unlocked": "Unlocked the day",
  "record.closing_changed": "Changed the closing balances",
  "stock_purchases.insert": "Added a purchase",
  "stock_purchases.update": "Changed a purchase",
  "stock_purchases.delete": "Removed a purchase",
  "transfers.insert": "Added a transfer",
  "transfers.update": "Changed a transfer",
  "transfers.delete": "Removed a transfer",
};

/** Owner only: who did what to this day. */
export async function fetchRecordChanges(recordId: string): Promise<Change[]> {
  const { data, error } = await supabase
    .from("audit_log")
    .select("id, actor_id, action, created_at")
    .eq("details->>record_id", recordId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  const ids = [...new Set(rows.map((r) => r.actor_id).filter((id): id is string => !!id))];
  const people = new Map<string, string>();
  if (ids.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", ids);
    for (const p of profiles ?? []) people.set(p.id, p.full_name);
  }
  return rows.map((r) => ({
    id: r.id,
    at: r.created_at,
    by: (r.actor_id && people.get(r.actor_id)) || "Someone",
    what: CHANGE_LABEL[r.action] ?? r.action,
  }));
}

export const recordChangesQueryOptions = (recordId: string) =>
  queryOptions({
    queryKey: ["records", "changes", recordId],
    queryFn: () => fetchRecordChanges(recordId),
  });
