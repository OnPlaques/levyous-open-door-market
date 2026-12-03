import { describe, expect, it } from "vitest";

import { STORE } from "@/config/store";
import { formatTime, getHoursSummary, getStoreStatus } from "./store-hours";

// Nairobi is UTC+3. These dates exercise the confirmed 6:30am–10:00pm daily hours.
describe("store opening hours", () => {
  it("opens at exactly 6:30am Nairobi on Monday", () => {
    expect(getStoreStatus(new Date("2026-11-30T03:30:00Z"), STORE.hours)).toEqual({
      isOpen: true,
      label: "Open now · until 10:00pm",
    });
  });

  it("is closed at 6:29am and says it opens today at 6:30am", () => {
    expect(getStoreStatus(new Date("2026-11-30T03:29:00Z"), STORE.hours)).toEqual({
      isOpen: false,
      label: "Closed · opens today at 6:30am",
    });
  });

  it("closes at exactly 10pm and points to the next day's 6:30am opening", () => {
    expect(getStoreStatus(new Date("2026-12-05T19:00:00Z"), STORE.hours)).toEqual({
      isOpen: false,
      label: "Closed · opens tomorrow at 6:30am",
    });
  });

  it("uses the same daily hours on Sunday", () => {
    expect(getStoreStatus(new Date("2026-12-06T03:29:00Z"), STORE.hours).isOpen).toBe(false);
    expect(getStoreStatus(new Date("2026-12-06T03:30:00Z"), STORE.hours).isOpen).toBe(true);
    expect(getStoreStatus(new Date("2026-12-06T19:00:00Z"), STORE.hours)).toEqual({
      isOpen: false,
      label: "Closed · opens tomorrow at 6:30am",
    });
  });

  it("formats the confirmed times in friendly 12-hour form", () => {
    expect(formatTime("06:30")).toBe("6:30am");
    expect(formatTime("22:00")).toBe("10:00pm");
  });

  it("shows the week as one Monday – Sunday line", () => {
    expect(getHoursSummary(STORE.hours)).toEqual([
      { days: "Monday – Sunday", time: "6:30am – 10:00pm" },
    ]);
  });
});
