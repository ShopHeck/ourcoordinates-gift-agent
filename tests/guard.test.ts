import { describe, it, expect } from "vitest";
import { checkRequest, costOf, checkBudget, recordSpend, LIMITS } from "@/lib/guard";

describe("store guard", () => {
  it("rejects long text and long chats", () => {
    expect(checkRequest([], "x".repeat(LIMITS.maxTextChars + 1))).toMatch(/under/);
    const many = Array.from({ length: LIMITS.maxUserTurns }, () => ({ role: "user", content: "hi" }));
    expect(checkRequest(many, "hi")).toMatch(/refresh/i);
    expect(checkRequest([], "the pier")).toBeNull();
  });
  it("prices usage", () => {
    expect(costOf({ input_tokens: 1_000_000, output_tokens: 0 })).toBeCloseTo(LIMITS.inputUsdPerMTok);
  });
  it("stops at the monthly budget", async () => {
    expect(await checkBudget("1.1.1.1")).toBeNull();
    await recordSpend(LIMITS.monthlyBudgetUsd);
    expect(await checkBudget("1.1.1.1")).toMatch(/resting/);
  });
});
