import { describe, expect, it } from "@jest/globals";
import { FieldValue } from "firebase-admin/firestore";
import { toUsageUpdate } from "../src/services/usage-service.js";

const usage = { model: "gemini-2.5-flash", inputTokens: 1200, outputTokens: 80, thinkingTokens: 0 };

describe("toUsageUpdate", () => {
  it("adds the call to the interview totals and to its operation", () => {
    const update = toUsageUpdate({ email: "a@b.com", role: "software engineer", operation: "reply", usage });

    expect(update).toMatchObject({ email: "a@b.com", role: "software engineer", model: "gemini-2.5-flash" });
    expect(update.calls).toEqual(FieldValue.increment(1));
    expect(update.inputTokens).toEqual(FieldValue.increment(1200));
    expect(update.outputTokens).toEqual(FieldValue.increment(80));
    expect(update.operations.reply.inputTokens).toEqual(FieldValue.increment(1200));
    expect(typeof update.updatedAt).toBe("string");
  });

  it("leaves the role untouched when it is unknown (feedback after the session ended)", () => {
    const update = toUsageUpdate({ email: "a@b.com", role: null, operation: "feedback", usage });
    expect(update).not.toHaveProperty("role");
    expect(update.operations).toHaveProperty("feedback");
  });
});
