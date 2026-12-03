import { describe, expect, it } from "vitest";

import { formatKsh, parseMoney } from "./money";

describe("money inputs", () => {
  it("rejects negative amounts", () => {
    expect(parseMoney("-5")).toBeNull();
  });

  it("rejects blank and non-number amounts", () => {
    expect(parseMoney("")).toBeNull();
    expect(parseMoney("  ")).toBeNull();
    expect(parseMoney("abc")).toBeNull();
  });

  it("accepts zero and normal amounts, with or without commas", () => {
    expect(parseMoney("0")).toBe(0);
    expect(parseMoney("1,250.50")).toBe(1250.5);
  });

  it("shows amounts in Kenya shillings", () => {
    expect(formatKsh(1250)).toBe("KSh 1,250");
  });
});
