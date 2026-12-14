import { describe, expect, it } from "vitest";

import { dayFlags, expectedBalances, shopNow, summariseDay } from "./daily-record";

const opening = { cash: 5000, float: 20000, till: 3000 };

describe("daily record sums", () => {
  it("a purchase reduces exactly the balance it was paid from, by exactly its amount", () => {
    const expected = expectedBalances(opening, [{ amount: 1200, paidFrom: "float" }], []);
    expect(expected).toEqual({ cash: 5000, float: 18800, till: 3000 });
  });

  it("a transfer moves money between two balances without changing the total", () => {
    const expected = expectedBalances(opening, [], [{ amount: 2000, from: "till", to: "cash" }]);
    expect(expected).toEqual({ cash: 7000, float: 20000, till: 1000 });
  });

  it("implied takings = (closing total − opening total) + stock purchases", () => {
    const summary = summariseDay({
      opening,
      closing: { cash: 6000, float: 19000, till: 7500 },
      purchases: [
        { amount: 1500, paidFrom: "cash" },
        { amount: 500, paidFrom: "till" },
      ],
      transfers: [{ amount: 1000, from: "till", to: "cash" }],
    });
    // (32,500 − 28,000) + 2,000
    expect(summary.impliedTakings).toBe(6500);
    // Till: 3,000 − 500 − 1,000 = 1,500 expected, closed at 7,500
    expect(summary.tillPayments).toBe(6000);
    // Cash + Float: 25,000 − 1,500 + 1,000 = 24,500 expected, closed at 25,000
    expect(summary.cashFloatTakings).toBe(500);
  });

  it("a customer deposit (Cash up, Float down) is not counted as takings", () => {
    const summary = summariseDay({
      opening,
      closing: { cash: 8000, float: 17000, till: 3000 },
      purchases: [],
      transfers: [],
    });
    expect(summary.impliedTakings).toBe(0);
  });

  it("has no takings until the closing balances are entered", () => {
    const summary = summariseDay({ opening, closing: null, purchases: [], transfers: [] });
    expect(summary.impliedTakings).toBeNull();
  });

  it("flags takings below zero", () => {
    const summary = summariseDay({
      opening,
      closing: { cash: 1000, float: 20000, till: 3000 },
      purchases: [],
      transfers: [],
    });
    expect(summary.impliedTakings).toBe(-4000);
    expect(dayFlags(summary)).toHaveLength(1);
  });

  it("does not flag an ordinary day", () => {
    const summary = summariseDay({
      opening,
      closing: { cash: 7000, float: 20000, till: 4000 },
      purchases: [],
      transfers: [],
    });
    expect(dayFlags(summary, 3000)).toEqual([]);
  });
});

describe("closing lower than the day before", () => {
  const opening = { cash: 1000, float: 500, till: 500 };
  it("flags it when no stock was bought and no money was sent", () => {
    const summary = summariseDay({
      opening,
      closing: { cash: 800, float: 500, till: 500 },
      purchases: [],
      transfers: [],
    });
    expect(dayFlags(summary).join(" ")).toContain("no stock was bought");
  });
  it("accepts it when money was sent to the owner", () => {
    const summary = summariseDay({
      opening,
      closing: { cash: 800, float: 500, till: 500 },
      purchases: [],
      transfers: [],
      ownerSends: [{ amount: 200, paidFrom: "cash" }],
    });
    expect(dayFlags(summary)).toEqual([]);
  });
});

describe("shopNow", () => {
  const start = { cash: 100, float: 50, till: 10 };
  const day = (date: string, over: object) => ({
    date,
    status: "submitted" as const,
    opening: start,
    closing: { cash: 300, float: 80, till: 40 },
    purchases: [],
    transfers: [],
    ownerSends: [],
    ...over,
  });
  it("uses the starting balances before any record", () => {
    expect(shopNow(start, []).basis).toBe("start");
  });
  it("follows the latest submitted closing", () => {
    const now = shopNow(start, [
      day("2026-12-01", {}),
      day("2026-12-02", { closing: { cash: 9, float: 8, till: 7 } }),
    ]);
    expect(now.balances).toEqual({ cash: 9, float: 8, till: 7 });
    expect(now.basis).toBe("closed");
  });
  it("shows the open day as expected so far", () => {
    const now = shopNow(start, [
      day("2026-12-03", {
        status: "open",
        closing: null,
        purchases: [{ amount: 20, paidFrom: "cash" }],
      }),
    ]);
    expect(now.balances).toEqual({ cash: 80, float: 50, till: 10 });
    expect(now.basis).toBe("today");
  });
});
