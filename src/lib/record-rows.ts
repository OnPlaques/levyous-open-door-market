// Daily record shapes and how they are read from the database. No browser-only code in here, so
// the server (notifications, nightly digest) can use the same reading with its own client.
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Account, Balances } from "@/lib/daily-record";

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

export const SELECT =
  "id, shop_id, record_date, status, opening_cash, opening_float, opening_till, closing_cash, closing_float, closing_till, submitted_at, unlocked_at, stock_purchases(id, supplier, description, amount, paid_from, receipt_path, created_at), transfers(id, from_account, to_account, amount, created_at), owner_transfers(id, amount, source, method, note, status, admin_note, created_at)";

const account = (value: string): Account =>
  value === "float" ? "float" : value === "till" ? "till" : "cash";

export type Row = {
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

export function toRecord(r: Row): DailyRecord {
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

/** Newest day first. With a signed-in client the database only returns shops that person may see. */
export async function fetchRecordsWith(
  client: SupabaseClient,
  filter: RecordFilter,
): Promise<DailyRecord[]> {
  const PAGE = 500;
  const all: DailyRecord[] = [];
  for (let page = 0; page < 6; page += 1) {
    let query = client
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
