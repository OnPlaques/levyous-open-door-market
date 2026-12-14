// Daily records: one per shop per day, with its stock purchases and transfers.
import { queryOptions } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import { localAuth } from "./session";
import type { Balances } from "@/lib/daily-record";
import { nairobiToday } from "@/lib/dates";
import {
  fetchRecordsWith,
  SELECT,
  toRecord,
  type DailyRecord,
  type Purchase,
  type Row,
  type Transfer,
  type RecordFilter,
} from "@/lib/record-rows";
import { prepareReceipt, receiptProblem } from "@/lib/receipt";

export async function fetchRecords(filter: RecordFilter): Promise<DailyRecord[]> {
  return fetchRecordsWith(supabase as unknown as SupabaseClient, filter);
}

/** Each shop's newest day only: light enough for the Shops page, whatever the history. */
export async function fetchLatestPerShop(shopIds: string[]): Promise<DailyRecord[]> {
  const client = supabase as unknown as SupabaseClient;
  const rows = await Promise.all(
    shopIds.map(async (id) => {
      const { data, error } = await client
        .from("daily_records")
        .select(SELECT)
        .eq("shop_id", id)
        .order("record_date", { ascending: false })
        .limit(1);
      if (error) throw new Error(error.message);
      return ((data ?? []) as unknown as Row[]).map(toRecord);
    }),
  );
  return rows.flat();
}

export const latestPerShopQueryOptions = (shopIds: string[]) =>
  queryOptions({
    queryKey: ["records", "latest", ...shopIds],
    queryFn: () => fetchLatestPerShop(shopIds),
    enabled: shopIds.length > 0,
  });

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
  const auth = await localAuth();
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
  const auth = await localAuth();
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

export type { DailyRecord, OwnerSend, Purchase, RecordFilter, Transfer } from "@/lib/record-rows";
