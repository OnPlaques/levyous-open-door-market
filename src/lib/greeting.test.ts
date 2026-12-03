import { describe, expect, it } from "vitest";

import { firstNameOf, greetingForHour, WELCOME_QUOTE } from "./greeting";

describe("welcome greeting", () => {
  it("says good morning before 12pm", () => {
    expect(greetingForHour(0)).toBe("Good morning");
    expect(greetingForHour(11)).toBe("Good morning");
  });

  it("says good afternoon from 12pm until early evening", () => {
    expect(greetingForHour(12)).toBe("Good afternoon");
    expect(greetingForHour(16)).toBe("Good afternoon");
  });

  it("says good evening after that", () => {
    expect(greetingForHour(17)).toBe("Good evening");
    expect(greetingForHour(23)).toBe("Good evening");
  });

  it("greets by first name", () => {
    expect(firstNameOf("Levis Cheboiwo")).toBe("Levis");
  });

  it("keeps the fixed message and its author", () => {
    expect(WELCOME_QUOTE.text).toBe("Quality means doing it right when no one is looking.");
    expect(WELCOME_QUOTE.author).toBe("Henry Ford, Founder of Ford Motor Company");
  });
});
