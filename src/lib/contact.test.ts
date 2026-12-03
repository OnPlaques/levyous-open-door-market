import { describe, expect, it } from "vitest";

import { CATEGORIES } from "@/config/store";
import { getPhoneUrl, getWhatsAppUrl } from "./contact";

describe("WhatsApp ordering links", () => {
  it("uses the confirmed shop number for every call action", () => {
    expect(getPhoneUrl()).toBe("tel:+254725520386");
  });

  it("keeps a category enquiry as a pre-filled WhatsApp message", () => {
    const url = getWhatsAppUrl(CATEGORIES[0]!.message);
    expect(url).toContain("https://wa.me/254792910360?text=");
    expect(decodeURIComponent(url)).toContain("Hello Levyous Food Store");
    expect(decodeURIComponent(url)).toContain("ask about your groceries");
  });
});
