import { describe, expect, it } from "vitest";

import type { PublishedItem } from "./catalogue";
import { alternativesFor, buildWholesaleMessage, groupWholesale, searchWholesale } from "./wholesale";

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

describe("wholesale WhatsApp message", () => {
  it("lists each line with its price and then the total", () => {
    const message = buildWholesaleMessage(
      "Hello, I would like to order these wholesale items:",
      [
        { name: "Sugar", detail: "50 kg sack", unitPrice: 5000, quantity: 2 },
        { name: "Kensalt", detail: "500 g bale", unitPrice: 30, quantity: 10 },
      ],
      "Please confirm.",
    );
    expect(message).toContain("1. Sugar (50 kg sack) x 2 @ KSh 5,000 = KSh 10,000");
    expect(message).toContain("2. Kensalt (500 g bale) x 10 @ KSh 30 = KSh 300");
    expect(message).toContain("Total: KSh 10,300");
    expect(message.endsWith("Please confirm.")).toBe(true);
  });

  it("says when a price is still to be confirmed", () => {
    const message = buildWholesaleMessage(
      "Hi",
      [{ name: "Rice", detail: "", unitPrice: null, quantity: 1 }],
      "Thanks",
    );
    expect(message).toContain("price to confirm");
    expect(message).toContain("Please confirm the prices and my total.");
  });
});
