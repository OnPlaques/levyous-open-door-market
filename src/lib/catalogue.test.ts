import { describe, expect, it } from "vitest";

import { toSchoolGroups, type PublishedItem } from "./catalogue";

const row = (over: Partial<PublishedItem>): PublishedItem => ({
  id: "x",
  name: "Exercise book – A5",
  category: "Books & paper",
  unit: "",
  price: null,
  description: "",
  choices: "",
  ...over,
});

describe("website school list", () => {
  it("never shows a made-up price: an item without a price stays unpriced", () => {
    const groups = toSchoolGroups([row({ unit: "32 pages" }), row({ unit: "48 pages", price: 35 })]);
    expect(groups[0]?.items[0]?.variants).toEqual([
      { label: "32 pages", price: null },
      { label: "48 pages", price: 35 },
    ]);
  });

  it("keeps colours and other choices for the customer to pick", () => {
    const groups = toSchoolGroups([
      row({ name: "School shoes", category: "Shoes & socks", choices: "Black, Brown" }),
    ]);
    expect(groups[0]?.items[0]?.choices?.[0]?.values).toEqual(["Black", "Brown"]);
  });
});
