import { describe, expect, it } from "vitest";
import { CONTACT, normalizeAccessCode, percent, usernameToEmail } from "./identity";

describe("identity rules", () => {
  it("maps usernames to one internal login regardless of case/spaces", () => {
    expect(usernameToEmail(" Ahmed.Ali ")).toBe("ahmed.ali@students.engmousa.app");
  });
  it("normalizes access codes typed with dashes or lowercase", () => {
    expect(normalizeAccessCode("ab12-cd34")).toBe("AB12CD34");
  });
  it("computes percentages", () => {
    expect(percent(7, 10)).toBe(70);
    expect(percent(5, 0)).toBe(0);
  });
  it("uses the teacher's real contact number", () => {
    expect(CONTACT.tel).toBe("tel:+201067712867");
    expect(CONTACT.whatsapp.startsWith("https://wa.me/201067712867")).toBe(true);
  });
});

