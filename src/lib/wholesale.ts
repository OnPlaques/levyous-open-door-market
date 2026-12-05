import type { PublishedItem } from "./catalogue";

/** Lower-case letters and digits only, so "Ken Salt", "kensalt" and "KEN-SALT" match. */
export function norm(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

export function isAvailable(item: PublishedItem): boolean {
  return item.available !== false;
}

const compare = (a: string, b: string) =>
  a.localeCompare(b, "en", { sensitivity: "base", numeric: true });

export type WholesaleGroup = { name: string; items: PublishedItem[] };

/** Types A to Z, and inside each type the products A to Z, so the list is always in order. */
export function groupWholesale(items: readonly PublishedItem[]): WholesaleGroup[] {
  const groups = new Map<string, WholesaleGroup>();
  for (const item of items) {
    const name = item.category.trim() || "Other products";
    const key = norm(name);
    const group = groups.get(key) ?? { name, items: [] };
    groups.set(key, group);
    group.items.push(item);
  }
  return [...groups.values()]
    .sort((a, b) => compare(a.name, b.name))
    .map((group) => ({
      name: group.name,
      items: [...group.items].sort((a, b) => compare(a.name, b.name) || compare(a.unit, b.unit)),
    }));
}

/**
 * Other brands of the same type that are available, one pack per brand,
 * preferring the same pack size as the product that is not available.
 */
export function alternativesFor(
  item: Pick<PublishedItem, "name" | "category" | "unit">,
  items: readonly PublishedItem[],
  limit = 3,
): PublishedItem[] {
  const type = norm(item.category);
  if (!type) return [];
  return pickBrands(
    items.filter(
      (other) =>
        isAvailable(other) && norm(other.category) === type && norm(other.name) !== norm(item.name),
    ),
    item.unit,
    limit,
  );
}

function pickBrands(pool: readonly PublishedItem[], unit: string, limit: number): PublishedItem[] {
  const brands = new Map<string, PublishedItem>();
  for (const candidate of pool) {
    const key = norm(candidate.name);
    const current = brands.get(key);
    const sameUnit = norm(candidate.unit) === norm(unit);
    if (!current || (sameUnit && norm(current.unit) !== norm(unit))) brands.set(key, candidate);
  }
  return [...brands.values()]
    .sort(
      (a, b) =>
        Number(norm(b.unit) === norm(unit)) - Number(norm(a.unit) === norm(unit)) ||
        compare(a.name, b.name),
    )
    .slice(0, limit);
}

export type SearchResult = {
  /** Products to show. Everything when nothing was typed. */
  matches: PublishedItem[];
  /** Set when nothing matched at all: what was typed and the type of product it looks like. */
  noMatch: { typed: string; type: string | null; alternatives: PublishedItem[] } | null;
};

export function searchWholesale(query: string, items: readonly PublishedItem[]): SearchResult {
  const q = norm(query);
  if (!q) return { matches: [...items], noMatch: null };
  const matches = items.filter((item) => norm(`${item.name} ${item.category} ${item.unit}`).includes(q));
  if (matches.length > 0) return { matches, noMatch: null };

  // Nothing matches. If the words contain a type we sell ("kensalt" has "salt"),
  // offer the available products of that type.
  const types = new Map<string, string>();
  for (const item of items) {
    const key = norm(item.category);
    if (key.length >= 3 && q.includes(key)) types.set(key, item.category.trim());
  }
  const typeKeys = [...types.keys()];
  const pool = items.filter((item) => isAvailable(item) && typeKeys.includes(norm(item.category)));
  return {
    matches: [],
    noMatch: {
      typed: query.trim(),
      type: typeKeys.length > 0 ? (types.get(typeKeys[0]!) ?? null) : null,
      alternatives: pickBrands(pool, "", 4),
    },
  };
}

export type WholesaleOrderLine = {
  name: string;
  detail: string;
  unitPrice: number | null;
  quantity: number;
};

const money = (amount: number) => `KSh ${amount.toLocaleString("en-KE")}`;

/** The WhatsApp message for a wholesale list: each line with its price, then the total. */
export function buildWholesaleMessage(
  intro: string,
  lines: readonly WholesaleOrderLine[],
  outro: string,
): string {
  let total = 0;
  let unpriced = 0;
  const rows = lines.map((line, index) => {
    const label = line.detail ? `${line.name} (${line.detail})` : line.name;
    if (line.unitPrice === null) {
      unpriced += 1;
      return `${index + 1}. ${label} x ${line.quantity}, price to confirm`;
    }
    const sum = line.unitPrice * line.quantity;
    total += sum;
    return `${index + 1}. ${label} x ${line.quantity} @ ${money(line.unitPrice)} = ${money(sum)}`;
  });
  const closing =
    unpriced === 0
      ? `Total: ${money(total)}`
      : total > 0
        ? `Total so far: ${money(total)}. Please confirm the price of the other items.`
        : "Please confirm the prices and my total.";
  return [intro, "", ...rows, "", closing, outro].join("\n");
}
