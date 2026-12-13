import { describe, expect, it } from "vitest";

import { dayFlags, summariseDay } from "./daily-record";
import {
  EAGLE_EYE,
  openFlagCount,
  scanShops,
  withReviews,
  type ScanRecord,
  type ScanShop,
} from "./eagle-eye";

const SHOP = "shop-1";
const shops: ScanShop[] = [{ id: SHOP, createdOn: null }];
const base = { cash: 1000, float: 500, till: 500 };
const withCash = (cash: number) => ({ cash, float: 500, till: 500 });

let counter = 0;
function day(date: string, over: Partial<ScanRecord> = {}): ScanRecord {
  counter += 1;
  return {
    id: `rec-${counter}`,
    shopId: SHOP,
    date,
    status: "submitted",
    opening: base,
    closing: withCash(1500),
    submittedAt: `${date}T16:00:00Z`,
    unlockedAt: null,
    purchases: [],
    transfers: [],
    ownerSends: [],
    ...over,
  };
}

const scan = (records: ScanRecord[], today = "2026-12-20", from = "2026-12-14") =>
  scanShops({ records, shops, today, from });
const rules = (records: ScanRecord[], today?: string, from?: string) =>
  scan(records, today, from).map((flag) => flag.rule);

const bought = (id: string, amount: number, receiptPath: string | null = "r.jpg") => ({
  id,
  supplier: "Mama Njeri",
  description: "Sugar",
  amount,
  paidFrom: "cash" as const,
  receiptPath,
});
const sent = (status: "pending" | "confirmed" | "rejected", id = `s-${status}`) => ({
  id,
  amount: 200,
  source: "cash" as const,
  status,
});

describe("closing lower than the day before", () => {
  const lower = { closing: withCash(800) };

  it("flags it when no stock was bought and no money was sent", () => {
    const found = scan([day("2026-12-15", lower)]).filter((f) => f.rule === "closing_lower");
    expect(found).toHaveLength(1);
    expect(found[0]?.severity).toBe("high");
    expect(found[0]?.detail).toContain("no stock was bought");
  });

  it("accepts it when money was sent to the owner", () => {
    const record = day("2026-12-15", { ...lower, ownerSends: [sent("pending")] });
    expect(rules([record])).not.toContain("closing_lower");
  });

  it("accepts it when stock was bought", () => {
    const record = day("2026-12-15", { ...lower, purchases: [bought("p1", 200)] });
    expect(rules([record])).not.toContain("closing_lower");
  });

  it("still flags it when the money sent was rejected", () => {
    const record = day("2026-12-15", { ...lower, ownerSends: [sent("rejected")] });
    expect(rules([record])).toContain("closing_lower");
  });
});

describe("agrees with the notes on each day's record", () => {
  it("raises a flag for every note the record screen would show", () => {
    const cases: Partial<ScanRecord>[] = [
      { closing: withCash(800) },
      { closing: withCash(1500) },
      { closing: { cash: 1000, float: 500, till: 200 } },
      {
        purchases: [{ ...bought("p", 5000), paidFrom: "till" as const }],
        closing: { cash: 1000, float: 500, till: 0 },
      },
    ];
    const figureRules = [
      "overspent",
      "closing_lower",
      "takings_below_zero",
      "till_short",
      "cash_float_short",
    ];
    for (const extra of cases) {
      const record = day("2026-12-15", extra);
      const summary = summariseDay({
        opening: record.opening,
        closing: record.closing,
        purchases: record.purchases,
        transfers: record.transfers,
        ownerSends: [],
      });
      const found = scan([record]).filter((f) => figureRules.includes(f.rule));
      expect(found).toHaveLength(dayFlags(summary).length);
    }
  });
});

describe("receipts", () => {
  it("flags a big purchase with no receipt", () => {
    const record = day("2026-12-15", {
      purchases: [bought("p", 2000, null)],
      closing: withCash(2500),
    });
    expect(rules([record])).toContain("no_receipt");
  });

  it("leaves small purchases and purchases with a receipt alone", () => {
    const small = day("2026-12-15", {
      purchases: [bought("a", EAGLE_EYE.receiptFrom - 1, null)],
      closing: withCash(2500),
    });
    const photo = day("2026-12-16", {
      purchases: [bought("b", 9000, "r.jpg")],
      closing: withCash(9500),
    });
    expect(rules([small, photo])).not.toContain("no_receipt");
  });
});

describe("the same purchase twice", () => {
  const first = { purchases: [bought("a", 3500)], opening: withCash(5000) };

  it("flags the second one on the next day", () => {
    const a = day("2026-12-15", { ...first, closing: withCash(3000) });
    const b = day("2026-12-16", {
      purchases: [bought("b", 3500)],
      opening: withCash(3000),
      closing: withCash(5000),
    });
    const found = scan([a, b]).filter((f) => f.rule === "duplicate_purchase");
    expect(found).toHaveLength(1);
    expect(found[0]?.key).toBe("duplicate_purchase:b");
  });

  it("ignores the same purchase a week apart", () => {
    const apart = { opening: withCash(3600), closing: withCash(100) };
    const a = day("2026-12-15", { purchases: [bought("a", 3500)], ...apart });
    const b = day("2026-12-22", { purchases: [bought("b", 3500)], ...apart });
    expect(rules([a, b], "2026-12-30")).not.toContain("duplicate_purchase");
  });
});

describe("money sent to the owner", () => {
  const record = (date: string, status: "pending" | "confirmed") =>
    day(date, {
      ownerSends: [{ ...sent(status), amount: 5000 }],
      opening: withCash(6000),
      closing: withCash(1500),
    });

  it("is flagged when still waiting after two days", () => {
    expect(rules([record("2026-12-15", "pending")], "2026-12-17")).toContain("funds_waiting");
  });

  it("is not flagged within two days, or once confirmed", () => {
    const soon = rules([record("2026-12-16", "pending")], "2026-12-17");
    const done = rules([record("2026-12-15", "confirmed")], "2026-12-20");
    expect(soon).not.toContain("funds_waiting");
    expect(done).not.toContain("funds_waiting");
  });
});

describe("late and missed days", () => {
  it("flags a day submitted days later, but not one the owner unlocked", () => {
    const late = { submittedAt: "2026-12-18T10:00:00Z" };
    const unlocked = { ...late, unlockedAt: "2026-12-17T08:00:00Z" };
    expect(rules([day("2026-12-15", late)])).toContain("late_submit");
    expect(rules([day("2026-12-15", unlocked)])).not.toContain("late_submit");
  });

  it("counts missed days from the start day, and never today", () => {
    const found = scan([day("2026-12-16")], "2026-12-18", "2026-12-01");
    const missed = found.filter((f) => f.rule === "missed_day").map((f) => f.date);
    expect(missed.sort()).toEqual(["2026-12-14", "2026-12-15", "2026-12-17"]);
  });

  it("does not count days before the shop was added", () => {
    const young: ScanShop[] = [{ id: SHOP, createdOn: "2026-12-16" }];
    const found = scanShops({ records: [], shops: young, today: "2026-12-19", from: "2026-12-01" });
    expect(found.map((f) => f.date).sort()).toEqual(["2026-12-17", "2026-12-18"]);
  });
});

describe("usual takings", () => {
  const usual = ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18"].map((d) =>
    day(d),
  );

  it("flags a day far above the shop's usual", () => {
    const big = day("2026-12-19", { closing: withCash(4000) });
    expect(rules([...usual, big], "2026-12-21")).toContain("takings_high");
  });

  it("flags a day far below the shop's usual", () => {
    const small = day("2026-12-19", { closing: withCash(1100) });
    expect(rules([...usual, small], "2026-12-21")).toContain("takings_low");
  });

  it("says nothing about an ordinary day", () => {
    expect(rules([...usual, day("2026-12-19")], "2026-12-20")).toEqual([]);
  });

  it("says nothing when the shop has too few earlier days", () => {
    const records = [day("2026-12-14"), day("2026-12-15", { closing: withCash(9000) })];
    expect(rules(records, "2026-12-17")).not.toContain("takings_high");
  });
});

describe("owner's answers", () => {
  it("attach to the same problem, and only open serious flags are counted", () => {
    const record = day("2026-12-15", { closing: withCash(800) });
    const flags = scan([record], "2026-12-16", "2026-12-15");
    const key = flags.find((f) => f.rule === "closing_lower")?.key ?? "";
    const normal = withReviews(flags, new Map([[key, "normal" as const]]));
    const wrong = withReviews(flags, new Map([[key, "wrong" as const]]));
    expect(openFlagCount(withReviews(flags, new Map()))).toBe(1);
    expect(openFlagCount(normal)).toBe(0);
    expect(wrong.find((f) => f.key === key)?.verdict).toBe("wrong");
  });
});
