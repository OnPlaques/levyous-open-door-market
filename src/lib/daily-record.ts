// The sums behind a shop's daily record. Screens only show what these return.
export const ACCOUNTS = ["cash", "float", "till"] as const;
export type Account = (typeof ACCOUNTS)[number];
export type Balances = Record<Account, number>;

export const ACCOUNT_LABEL: Record<Account, string> = {
  cash: "Cash",
  float: "Float",
  till: "Till",
};

export type PurchaseLine = { amount: number; paidFrom: Account };
export type TransferLine = { amount: number; from: Account; to: Account };

const round = (value: number) => Math.round(value * 100) / 100;
export const sumBalances = (b: Balances) => round(b.cash + b.float + b.till);

/** Opening, minus purchases paid from each account, plus or minus transfers. */
export function expectedBalances(
  opening: Balances,
  purchases: readonly PurchaseLine[],
  transfers: readonly TransferLine[],
  ownerSends: readonly PurchaseLine[] = [],
): Balances {
  const expected: Balances = { ...opening };
  for (const p of purchases) expected[p.paidFrom] = round(expected[p.paidFrom] - p.amount);
  for (const s of ownerSends) expected[s.paidFrom] = round(expected[s.paidFrom] - s.amount);
  for (const t of transfers) {
    expected[t.from] = round(expected[t.from] - t.amount);
    expected[t.to] = round(expected[t.to] + t.amount);
  }
  return expected;
}

export type DaySummary = {
  expected: Balances;
  purchasesTotal: number;
  /** Money sent to the owner that was not rejected. */
  sentTotal: number;
  openingTotal: number;
  closingTotal: number | null;
  /** (closing total − opening total) + stock purchases. Null until the day is closed. */
  impliedTakings: number | null;
  /** Digital payments for goods: how much the Till grew beyond purchases and transfers. */
  tillPayments: number | null;
  /** Cash and Float counted together, because deposits and withdrawals only move money between them. */
  cashFloatTakings: number | null;
};

export function summariseDay(input: {
  opening: Balances;
  closing: Balances | null;
  purchases: readonly PurchaseLine[];
  transfers: readonly TransferLine[];
  /** Money sent to the owner (leave out any the owner rejected). */
  ownerSends?: readonly PurchaseLine[];
}): DaySummary {
  const { opening, closing, purchases, transfers } = input;
  const ownerSends = input.ownerSends ?? [];
  const expected = expectedBalances(opening, purchases, transfers, ownerSends);
  const purchasesTotal = round(purchases.reduce((sum, p) => sum + p.amount, 0));
  const sentTotal = round(ownerSends.reduce((sum, p) => sum + p.amount, 0));
  const openingTotal = sumBalances(opening);
  if (!closing) {
    return {
      expected,
      purchasesTotal,
      sentTotal,
      openingTotal,
      closingTotal: null,
      impliedTakings: null,
      tillPayments: null,
      cashFloatTakings: null,
    };
  }
  const closingTotal = sumBalances(closing);
  return {
    expected,
    purchasesTotal,
    sentTotal,
    openingTotal,
    closingTotal,
    impliedTakings: round(closingTotal - openingTotal + purchasesTotal + sentTotal),
    tillPayments: round(closing.till - expected.till),
    cashFloatTakings: round(closing.cash + closing.float - (expected.cash + expected.float)),
  };
}

/**
 * Calm notes for the owner about anything unusual. `usualTakings` is the
 * shop's recent average, when there are enough earlier days to compare with.
 */
export function dayFlags(summary: DaySummary, usualTakings: number | null = null): string[] {
  const flags: string[] = [];
  for (const account of ACCOUNTS) {
    if (summary.expected[account] < 0) {
      flags.push(
        `More was paid from ${ACCOUNT_LABEL[account]} than it held. A purchase or transfer may be missing.`,
      );
    }
  }
  if (summary.impliedTakings === null) return flags;
  if (summary.impliedTakings < 0) {
    flags.push(
      summary.purchasesTotal === 0 && summary.sentTotal === 0
        ? "Closing is lower than the day before, and no stock was bought and no money was sent to the owner. Please check."
        : "Takings work out below zero. A closing balance, purchase or transfer may be wrong.",
    );
  } else {
    if (summary.tillPayments !== null && summary.tillPayments < 0) {
      flags.push("The Till closed lower than the purchases and transfers explain.");
    }
    if (summary.cashFloatTakings !== null && summary.cashFloatTakings < 0) {
      flags.push("Cash and Float together closed lower than the purchases and transfers explain.");
    }
  }
  if (usualTakings !== null && usualTakings > 0 && summary.impliedTakings >= 0) {
    if (summary.impliedTakings > usualTakings * 2) {
      flags.push("Takings are much higher than usual for this shop.");
    } else if (summary.impliedTakings < usualTakings / 2) {
      flags.push("Takings are much lower than usual for this shop.");
    }
  }
  return flags;
}

/** Reads a stored list of balances a worker records; anything odd means all three. */
export function parseTracks(value: unknown): Account[] {
  if (!Array.isArray(value)) return [...ACCOUNTS];
  const picked = ACCOUNTS.filter((a) => value.includes(a));
  return picked.length > 0 ? picked : [...ACCOUNTS];
}

export type ShopNow = {
  balances: Balances;
  /** "closed" = last submitted day, "today" = the open day so far, "start" = no records yet. */
  basis: "closed" | "today" | "start";
  /** The day the figures come from (YYYY-MM-DD), when there is one. */
  day: string | null;
};

type RecordLike = {
  date: string;
  status: "open" | "submitted";
  opening: Balances;
  closing: Balances | null;
  purchases: readonly PurchaseLine[];
  transfers: readonly TransferLine[];
  ownerSends: readonly { amount: number; source: Account; status: string }[];
};

/** What a shop holds right now: follows the daily records, starting from the owner's starting balances. */
export function shopNow(starting: Balances, records: readonly RecordLike[]): ShopNow {
  const latest = [...records].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  if (!latest) return { balances: { ...starting }, basis: "start", day: null };
  if (latest.status === "submitted" && latest.closing) {
    return { balances: latest.closing, basis: "closed", day: latest.date };
  }
  return {
    balances: expectedBalances(
      latest.opening,
      latest.purchases,
      latest.transfers,
      latest.ownerSends
        .filter((s) => s.status !== "rejected")
        .map((s) => ({ amount: s.amount, paidFrom: s.source })),
    ),
    basis: "today",
    day: latest.date,
  };
}
