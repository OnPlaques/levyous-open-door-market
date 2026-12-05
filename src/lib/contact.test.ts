import { describe, expect, it } from "vitest";

import { RETAIL } from "@/config/store";
import { getPhoneUrl, getWhatsAppUrl } from "./contact";

describe("WhatsApp ordering links", () => {
  it("uses the confirmed shop number for every call action", () => {
    expect(getPhoneUrl()).toBe("tel:+254725520386");
  });

  it("keeps a retail order as a pre-filled WhatsApp message", () => {
    const url = getWhatsAppUrl(RETAIL.message);
    expect(url).toContain("https://wa.me/254725520386?text=");
    expect(decodeURIComponent(url)).toContain("Hello Levyous Food Store");
    expect(decodeURIComponent(url)).toContain("place an order");
  });
});
