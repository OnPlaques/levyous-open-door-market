// Helpers for the monthly statements people upload to the Business Vault.

export const MAX_STATEMENT_BYTES = 10 * 1024 * 1024;

export type StatementKind = "mpesa" | "till";
export const KIND_LABEL: Record<StatementKind, string> = {
  mpesa: "M-Pesa statement",
  till: "Till statement",
};

/** First day of a month as YYYY-MM-01. */
export function monthStart(year: number, monthIndex: number): string {
  const d = new Date(Date.UTC(year, monthIndex, 1));
  return d.toISOString().slice(0, 10);
}

/** The last `count` months, newest first, starting with last month (statements come after a month ends). */
export function recentMonths(today: Date, count = 12): string[] {
  const out: string[] = [];
  for (let i = 1; i <= count; i++) {
    out.push(monthStart(today.getFullYear(), today.getMonth() - i));
  }
  return out;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "2026-11-01" becomes "November 2026". */
export function monthLabel(month: string): string {
  const [y, m] = month.split("-");
  return `${MONTHS[Number(m) - 1] ?? ""} ${y}`;
}

/** Checks the file before it is sent. Returns a plain message, or null when it is fine. */
export function statementProblem(
  file: { name: string; size: number },
  header: Uint8Array,
): string | null {
  if (file.size <= 0) return "That file is empty.";
  if (file.size > MAX_STATEMENT_BYTES) return "That file is too big. The limit is 10 MB.";
  const isPdf = header.length >= 4 && String.fromCharCode(...header.slice(0, 4)) === "%PDF";
  if (!isPdf) return "Please choose a PDF file.";
  return null;
}

/** A safe storage path: shop folder, month, kind and a random part. */
export function statementPath(
  shopId: string,
  month: string,
  kind: StatementKind,
  random: string,
): string {
  return `${shopId}/${month.slice(0, 7)}-${kind}-${random}.pdf`;
}
