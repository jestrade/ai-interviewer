import { describe, expect, it } from "@jest/globals";
import { currentMonth, limitReachedMessage, nextMonthlyUsage } from "../src/services/quota-service.js";

describe("currentMonth", () => {
  it("is the UTC calendar month", () => {
    expect(currentMonth(new Date("2026-12-31T23:30:00-05:00"))).toBe("2027-01");
    expect(currentMonth(new Date("2026-12-11T10:00:00Z"))).toBe("2026-12");
  });
});

describe("nextMonthlyUsage", () => {
  it("starts the count for a user with no usage yet", () => {
    expect(nextMonthlyUsage(undefined, "2026-12", 10)).toEqual({ allowed: true, usage: { month: "2026-12", interviews: 1 } });
  });

  it("adds one interview within the same month", () => {
    expect(nextMonthlyUsage({ month: "2026-12", interviews: 9 }, "2026-12", 10)).toEqual({
      allowed: true,
      usage: { month: "2026-12", interviews: 10 },
    });
  });

  it("refuses once the month's interviews are used up", () => {
    expect(nextMonthlyUsage({ month: "2026-12", interviews: 10 }, "2026-12", 10)).toEqual({ allowed: false, used: 10 });
  });

  it("resets the count in a new month", () => {
    expect(nextMonthlyUsage({ month: "2026-11", interviews: 10 }, "2026-12", 10)).toEqual({
      allowed: true,
      usage: { month: "2026-12", interviews: 1 },
    });
  });

  it("never refuses when the limit is 0 (unlimited)", () => {
    expect(nextMonthlyUsage({ month: "2026-12", interviews: 500 }, "2026-12", 0).allowed).toBe(true);
  });
});

describe("limitReachedMessage", () => {
  it("names the limit and when it resets", () => {
    expect(limitReachedMessage(10)).toMatch(/your 10 interviews for this month.*1st \(UTC\)/);
  });
});
