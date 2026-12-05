import { describe, expect, it } from "vitest";

import { SCHOOL } from "@/config/store";
import { getWhatsAppUrl } from "./contact";
import { buildSchoolOrderMessage, getSchoolOrderSummary } from "./school-order";
import type { SchoolOrderLine } from "./school-order";

const books: SchoolOrderLine = {
  key: "a",
  name: "Exercise book – A5",
  detail: "96 pages, Ruled",
  unitPrice: 50,
  quantity: 2,
};
const shoes: SchoolOrderLine = {
  key: "b",
  name: "School shoes",
  detail: "Size 4 – 6, Black",
  unitPrice: 300,
  quantity: 1,
};
const bucket: SchoolOrderLine = {
  key: "c",
  name: "Bucket",
  detail: "20 litres",
  unitPrice: null,
  quantity: 3,
};

describe("school shopping order", () => {
  it("sends every chosen item with its options and quantity to the shop's WhatsApp", () => {
    const message = buildSchoolOrderMessage(SCHOOL.messageIntro, [books, shoes]);
    expect(message).toContain("1. Exercise book – A5 (96 pages, Ruled) x 2");
    expect(message).toContain("2. School shoes (Size 4 – 6, Black) x 1");
    const url = getWhatsAppUrl(message);
    expect(url.startsWith("https://wa.me/254725520386?text=")).toBe(true);
    expect(decodeURIComponent(url)).toContain("School shoes (Size 4 – 6, Black) x 1");
  });

  it("adds up price times quantity for the total", () => {
    expect(getSchoolOrderSummary([books, shoes]).total).toBe(400);
    expect(buildSchoolOrderMessage("Hi", [books, shoes])).toContain("Total: KSh 400");
  });

  it("asks the shop to confirm prices instead of showing a total when items have no price", () => {
    const message = buildSchoolOrderMessage("Hi", [bucket]);
    expect(message).toContain("1. Bucket (20 litres) x 3");
    expect(message).toContain("Please confirm the prices and my total.");
    expect(message).not.toContain("KSh");
  });

  it("gives every school item a unique id and at least one option", () => {
    const items = SCHOOL.groups.flatMap((group) => group.items);
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
    expect(items.every((item) => item.variants.length > 0)).toBe(true);
  });
});
