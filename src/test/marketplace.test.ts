import { describe, it, expect } from "vitest";
import { countdown, money, whatsapp } from "@/lib/marketplace";
describe("GSM marketplace rules", () => {
  it("counts a rental from its expiration timestamp", () => {
    const now = Date.parse("2026-12-03T16:00:00Z");
    expect(countdown("2026-12-04T02:39:00Z", now)).toBe("10h 39m 0s remaining");
    expect(countdown("2026-12-04T02:39:00Z", now + 1000)).toBe("10h 38m 59s remaining");
  });
  it("ends the countdown rather than showing negative time", () => {
    expect(countdown("2026-12-03T16:00:00Z", Date.parse("2026-12-03T17:00:00Z"))).toBe(
      "Rental ended",
    );
  });
  it("uses the supplied Tanzanian WhatsApp contact", () => {
    expect(whatsapp).toBe("255772940535");
  });
  it("keeps TZS prices without cents", () => {
    expect(money(126484)).toBe("126,484 TZS");
  });
});
