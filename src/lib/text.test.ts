import { describe, expect, it } from "vitest";

import { fixText } from "./text";

describe("fixText", () => {
  it("repairs a garbled dash", () => {
    expect(fixText("Exercise book ΓÇô A5")).toBe("Exercise book – A5");
  });
  it("leaves normal text alone", () => {
    expect(fixText("Exercise book – A5")).toBe("Exercise book – A5");
  });
});
