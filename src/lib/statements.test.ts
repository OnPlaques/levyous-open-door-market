import { describe, expect, it } from "vitest";

import { monthLabel, recentMonths, statementPath, statementProblem } from "./statements";

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);

describe("statements", () => {
  it("lists last month first and crosses the year", () => {
    const m = recentMonths(new Date(2026, 0, 15), 3);
    expect(m).toEqual(["2025-12-01", "2025-11-01", "2025-10-01"]);
  });
  it("labels months", () => expect(monthLabel("2026-11-01")).toBe("November 2026"));
  it("accepts a PDF and rejects other files or big ones", () => {
    expect(statementProblem({ name: "a.pdf", size: 1000 }, pdf)).toBeNull();
    expect(statementProblem({ name: "a.pdf", size: 1000 }, new Uint8Array([1, 2, 3, 4]))).toMatch(
      /PDF/,
    );
    expect(statementProblem({ name: "a.pdf", size: 11 * 1024 * 1024 }, pdf)).toMatch(/big/);
    expect(statementProblem({ name: "a.pdf", size: 0 }, pdf)).toMatch(/empty/);
  });
  it("builds a path inside the shop folder", () =>
    expect(statementPath("s1", "2026-11-01", "mpesa", "ab")).toBe("s1/2026-11-mpesa-ab.pdf"));
});
