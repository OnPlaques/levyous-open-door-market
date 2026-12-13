// Eagle's Eye: looks across every shop's days and picks out what the owner should check.
// Plain rules do the finding, so the same records always give the same flags. The screens
// (and later the assistant) only show and explain what these return.
import {
  ACCOUNTS,
  ACCOUNT_LABEL,
  summariseDay,
  type Account,
  type Balances,
  type DaySummary,
  type TransferLine,
} from "@/lib/daily-record";
import { addDays, formatDay, listDays, nairobiToday } from "@/lib/dates";
import { formatKsh } from "@/lib/money";

/** The numbers behind the rules. Change them here to make Eagle's Eye stricter or calmer. */
export const EAGLE_EYE = {
  /** A purchase of at least this much (KSh) should have a receipt photo. */
  receiptFrom: 2000,
  /** The same supplier and amount twice within a day, from this amount (KSh) up. */
  duplicateFrom: 1000,
  /** "Usual takings" is the average of up to this many earlier days of the shop. */
  usualDays: 14,
  /** ...and is only used once the shop has at least this many earlier days. */
  usualMinDays: 5,
  /** Money sent to the owner that is still unconfirmed after this many days is flagged. */
  fundsWaitingDays: 2,
  /** A day submitted more than this many days after its date is flagged. */
  lateDays: 1,
  /** Missed days are counted from here, the same day the workspace block starts. */
  firstCountedDay: "2026-12-14",
} as const;

export type Severity = "high" | "medium" | "low";

export type ScanRecord = {
  id: string;
  shopId: string;
  date: string;
  status: "open" | "submitted";
  opening: Balances;
  closing: Balances | null;
  submittedAt: string | null;
  unlockedAt: string | null;
  purchases: readonly {
    id: string;
    supplier: string;
    description: string;
    amount: number;
    paidFrom: Account;
    receiptPath: string | null;
  }[];
  transfers: readonly TransferLine[];
  ownerSends: readonly {
    id: string;
    amount: number;
    source: Account;
    status: "pending" | "confirmed" | "rejected";
  }[];
};

export type ScanShop = {
  id: string;
  /** The day the shop was added (Nairobi), so days before it are never counted as missed. */
  createdOn: string | null;
};

export type EagleFlag = {
  /** Stays the same for the same problem, so a review sticks to it. */
  key: string;
  rule: string;
  severity: Severity;
  shopId: string;
  date: string;
  recordId: string | null;
  title: string;
  detail: string;
};

export type Verdict = "normal" | "wrong";
export type ReviewedFlag = EagleFlag & { verdict: Verdict | null };

const SEVERITY_RANK: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

const later = (a: string, b: string) => (a > b ? a : b);

const sendsToOwner = (record: ScanRecord) =>
  record.ownerSends
    .filter((send) => send.status !== "rejected")
    .map((send) => ({ amount: send.amount, paidFrom: send.source }));

function summarise(record: ScanRecord): DaySummary {
  return summariseDay({
    opening: record.opening,
    closing: record.closing,
    purchases: record.purchases,
    transfers: record.transfers,
    ownerSends: sendsToOwner(record),
  });
}

/** The shop's usual takings from its earlier submitted days, or null if there are too few. */
function usualTakings(earlier: readonly DaySummary[]): number | null {
  const recent = earlier
    .slice(-EAGLE_EYE.usualDays)
    .map((summary) => summary.impliedTakings)
    .filter((value): value is number => value !== null && value >= 0);
  if (recent.length < EAGLE_EYE.usualMinDays) return null;
  const average = recent.reduce((sum, value) => sum + value, 0) / recent.length;
  return average > 0 ? average : null;
}

export function scanShops(input: {
  records: readonly ScanRecord[];
  shops: readonly ScanShop[];
  today: string;
  /** The first day that was looked at. */
  from: string;
}): EagleFlag[] {
  const flags: EagleFlag[] = [];

  for (const shop of input.shops) {
    const records = input.records
      .filter((record) => record.shopId === shop.id)
      .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

    const add = (
      record: ScanRecord | null,
      day: string,
      rule: string,
      subject: string,
      severity: Severity,
      title: string,
      detail: string,
    ) =>
      flags.push({
        key: `${rule}:${subject}`,
        rule,
        severity,
        shopId: shop.id,
        date: day,
        recordId: record?.id ?? null,
        title,
        detail,
      });

    // 1. The figures of each submitted day.
    const earlier: DaySummary[] = [];
    for (const record of records) {
      if (record.status !== "submitted" || !record.closing) continue;
      const summary = summarise(record);
      const usual = usualTakings(earlier);
      earlier.push(summary);
      const on = formatDay(record.date);

      for (const account of ACCOUNTS) {
        if (summary.expected[account] < 0) {
          add(
            record,
            record.date,
            "overspent",
            `${record.id}:${account}`,
            "high",
            "Paid out more than the account held",
            `${on}: more was paid from ${ACCOUNT_LABEL[account]} than it held. A purchase or transfer may be missing.`,
          );
        }
      }

      const takings = summary.impliedTakings;
      if (takings !== null) {
        if (takings < 0) {
          if (summary.purchasesTotal === 0 && summary.sentTotal === 0) {
            add(
              record,
              record.date,
              "closing_lower",
              record.id,
              "high",
              "Closing is lower than the day before",
              `${on}: closing is ${formatKsh(-takings)} lower than the day before, and no stock was bought and no money was sent to you.`,
            );
          } else {
            add(
              record,
              record.date,
              "takings_below_zero",
              record.id,
              "high",
              "Takings work out below zero",
              `${on}: a closing balance, purchase or transfer may be wrong.`,
            );
          }
        } else {
          if (summary.tillPayments !== null && summary.tillPayments < 0) {
            add(
              record,
              record.date,
              "till_short",
              record.id,
              "medium",
              "The Till closed lower than expected",
              `${on}: the Till closed lower than the purchases and transfers explain.`,
            );
          }
          if (summary.cashFloatTakings !== null && summary.cashFloatTakings < 0) {
            add(
              record,
              record.date,
              "cash_float_short",
              record.id,
              "medium",
              "Cash and Float closed lower than expected",
              `${on}: Cash and Float together closed lower than the purchases and transfers explain.`,
            );
          }
          if (usual !== null && takings > usual * 2) {
            add(
              record,
              record.date,
              "takings_high",
              record.id,
              "medium",
              "Takings much higher than usual",
              `${on}: ${formatKsh(takings)} against about ${formatKsh(usual)} on a usual day.`,
            );
          } else if (usual !== null && takings < usual / 2) {
            add(
              record,
              record.date,
              "takings_low",
              record.id,
              "medium",
              "Takings much lower than usual",
              `${on}: ${formatKsh(takings)} against about ${formatKsh(usual)} on a usual day.`,
            );
          }
          if (
            takings === 0 &&
            record.purchases.length === 0 &&
            record.transfers.length === 0 &&
            record.ownerSends.length === 0
          ) {
            add(
              record,
              record.date,
              "no_activity",
              record.id,
              "low",
              "Nothing changed all day",
              `${on}: closing is exactly the same as opening, with no purchases or transfers. Was the shop closed?`,
            );
          }
        }
      }

      // 2. Receipts for bigger purchases.
      for (const purchase of record.purchases) {
        if (purchase.amount >= EAGLE_EYE.receiptFrom && !purchase.receiptPath) {
          const what =
            [purchase.supplier, purchase.description].filter(Boolean).join(" – ") || "A purchase";
          add(
            record,
            record.date,
            "no_receipt",
            purchase.id,
            "medium",
            "Purchase without a receipt photo",
            `${on}: ${what} for ${formatKsh(purchase.amount)} has no receipt photo.`,
          );
        }
      }

      // 3. A day that was submitted long after its date (unless the owner unlocked it).
      if (record.submittedAt && !record.unlockedAt) {
        const lateBy = daysBetween(record.date, nairobiToday(new Date(record.submittedAt)));
        if (lateBy > EAGLE_EYE.lateDays) {
          add(
            record,
            record.date,
            "late_submit",
            record.id,
            "low",
            "Day submitted late",
            `${on} was submitted ${lateBy} days after its date.`,
          );
        }
      }
    }

    // 4. The same purchase entered twice, on the same day or the next.
    type Entry = { id: string; date: string; record: ScanRecord; supplier: string; amount: number };
    const groups = new Map<string, Entry[]>();
    for (const record of records) {
      for (const purchase of record.purchases) {
        const supplier = purchase.supplier.trim();
        if (!supplier || purchase.amount < EAGLE_EYE.duplicateFrom) continue;
        const key = `${supplier.toLowerCase()}|${purchase.amount}`;
        const list = groups.get(key) ?? [];
        list.push({
          id: purchase.id,
          date: record.date,
          record,
          supplier,
          amount: purchase.amount,
        });
        groups.set(key, list);
      }
    }
    for (const list of groups.values()) {
      for (let i = 1; i < list.length; i += 1) {
        const previous = list[i - 1];
        const current = list[i];
        if (!previous || !current || daysBetween(previous.date, current.date) > 1) continue;
        add(
          current.record,
          current.date,
          "duplicate_purchase",
          current.id,
          "medium",
          "The same purchase twice?",
          `${current.supplier} for ${formatKsh(current.amount)} was entered on ${formatDay(previous.date)} and again on ${formatDay(current.date)}.`,
        );
      }
    }

    // 5. Money sent to the owner that nobody has confirmed yet.
    const waitingBefore = addDays(input.today, -EAGLE_EYE.fundsWaitingDays);
    for (const record of records) {
      if (record.date > waitingBefore) continue;
      for (const send of record.ownerSends) {
        if (send.status !== "pending") continue;
        add(
          record,
          record.date,
          "funds_waiting",
          send.id,
          "medium",
          "Money sent to you is still waiting",
          `${formatKsh(send.amount)} sent from ${ACCOUNT_LABEL[send.source]} on ${formatDay(record.date)} has not been confirmed. Check that it arrived, then confirm or reject it.`,
        );
      }
    }

    // 6. Days with no submitted record at all.
    const submittedDays = new Set(
      records.filter((record) => record.status === "submitted").map((record) => record.date),
    );
    let start = later(input.from, EAGLE_EYE.firstCountedDay);
    if (shop.createdOn) start = later(start, addDays(shop.createdOn, 1));
    for (const day of listDays(start, addDays(input.today, -1))) {
      if (submittedDays.has(day)) continue;
      const open = records.find((record) => record.date === day) ?? null;
      add(
        open,
        day,
        "missed_day",
        `${shop.id}:${day}`,
        "high",
        "No figures were submitted",
        `${formatDay(day)}: no daily record was submitted for this shop.`,
      );
    }
  }

  return flags.sort(
    (a, b) =>
      SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
      b.date.localeCompare(a.date) ||
      a.key.localeCompare(b.key),
  );
}

/** Adds the owner's earlier answers ("normal" or "looks wrong") to each flag. */
export function withReviews(
  flags: readonly EagleFlag[],
  reviews: ReadonlyMap<string, Verdict>,
): ReviewedFlag[] {
  return flags.map((flag) => ({ ...flag, verdict: reviews.get(flag.key) ?? null }));
}

/** Flags the owner has not answered yet. Small ones (low) do not count toward the badge. */
export function openFlagCount(flags: readonly ReviewedFlag[]): number {
  return flags.filter((flag) => flag.verdict === null && flag.severity !== "low").length;
}
