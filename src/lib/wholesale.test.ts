import { describe, expect, it } from "vitest";

import type { PublishedItem } from "./catalogue";
import { alternativesFor, groupWholesale, searchWholesale } from "./wholesale";

const item = (
  id: string,
  name: string,
  category: string,
  unit: string,
  price: number | null,
  available = true,
): PublishedItem => ({ id, name, category, unit, price, description: "", choices: "", available });

const items = [
  item("1", "Kensalt", "Salt", "500 g bale", 30, false),
  item("2", "Kensalt", "Salt", "200 g bale", 12, false),
  item("3", "Rock Salt", "Salt", "500 g bale", 28),
  item("4", "Lake Salt", "Salt", "200 g bale", 11),
  item("5", "Mwea Rice", "Rice", "50 kg sack", 5000),
];

describe("wholesale search", () => {
  it("finds a product even when it is not available", () => {
    expect(searchWholesale("kensalt", items).matches.map((i) => i.id)).toEqual(["1", "2"]);
  });

  it("offers other brands of the same type, same pack first", () => {
    expect(alternativesFor(items[0]!, items).map((i) => i.name)).toEqual(["Rock Salt", "Lake Salt"]);
    expect(alternativesFor(items[1]!, items).map((i) => i.name)).toEqual(["Lake Salt", "Rock Salt"]);
  });

  it("says sorry and offers the type when nothing matches", () => {
    const result = searchWholesale("kensalt premium", items);
    expect(result.matches).toEqual([]);
    expect(result.noMatch?.type).toBe("Salt");
    expect(result.noMatch?.alternatives.map((i) => i.name)).toEqual(["Lake Salt", "Rock Salt"]);
  });

  it("keeps the list in order", () => {
    expect(groupWholesale(items).map((g) => g.name)).toEqual(["Rice", "Salt"]);
  });
});
