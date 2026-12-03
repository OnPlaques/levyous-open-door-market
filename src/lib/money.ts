const KSH = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 2 });

export function formatKsh(amount: number): string {
  return `KSh ${KSH.format(amount)}`;
}

/**
 * Reads a money amount typed by a person. Returns null when it is blank,
 * not a number, negative, or has more than two decimal places.
 */
export function parseMoney(input: string): number | null {
  const cleaned = input.replace(/,/g, "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}
