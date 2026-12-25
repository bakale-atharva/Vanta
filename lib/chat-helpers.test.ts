import { describe, expect, it } from "vitest";
import {
  assertChatOwner,
  clampChatListLimit,
  deriveChatTitle,
  normalizeChatTitle,
  requireChatUserId,
} from "./chat-helpers";

describe("deriveChatTitle", () => {
  it("normalizes whitespace and newlines from the first message", () => {
    expect(deriveChatTitle("  Search   the\n\tVanta   files  ")).toBe(
      "Search the Vanta files",
    );
  });

  it("falls back to New chat when message is blank", () => {
    expect(deriveChatTitle("   \n\t  ")).toBe("New chat");
  });

  it("truncates long messages cleanly with an ellipsis", () => {
    const title = deriveChatTitle(
      "Search the Vanta files for Aurora Station and summarize its power budget, telemetry interval, and commander",
    );
    expect(title.length).toBeLessThanOrEqual(61);
    expect(title.endsWith("…")).toBe(true);
    expect(title).toBe(
      "Search the Vanta files for Aurora Station and summarize its…",
    );
  });

  it("truncates a single unbroken long token cleanly", () => {
    const longWord = "a".repeat(90);
    const title = deriveChatTitle(longWord);
    expect(title).toBe(`${"a".repeat(60)}…`);
  });
});

describe("normalizeChatTitle", () => {
  it("trims and collapses whitespace", () => {
    expect(normalizeChatTitle("  Aurora   Station  Log ")).toBe(
      "Aurora Station Log",
    );
  });

  it("throws when title is empty or whitespace-only", () => {
    expect(() => normalizeChatTitle("")).toThrow(/empty/i);
    expect(() => normalizeChatTitle("   \n ")).toThrow(/empty/i);
  });

  it("caps title length at 80 characters", () => {
    const result = normalizeChatTitle("x".repeat(120));
    expect(result.length).toBe(80);
  });
});

describe("chat ownership and auth guards", () => {
  it("rejects signed-out callers", () => {
    expect(() => requireChatUserId(null)).toThrow(/authentication required/i);
    expect(() => requireChatUserId({ subject: "   " })).toThrow(
      /authentication required/i,
    );
  });

  it("returns subject for authenticated callers", () => {
    expect(requireChatUserId({ subject: "user_123" })).toBe("user_123");
  });

  it("rejects missing chats and cross-user access", () => {
    expect(() => assertChatOwner(null, "user_a")).toThrow(/not found/i);
    expect(() =>
      assertChatOwner({ ownerId: "user_a", title: "Private" }, "user_b"),
    ).toThrow(/forbidden/i);
  });

  it("allows the owner to access their chat", () => {
    const chat = { ownerId: "user_a", title: "Private" };
    expect(assertChatOwner(chat, "user_a")).toBe(chat);
  });

  it("clamps chat list limits safely", () => {
    expect(clampChatListLimit(undefined)).toBe(50);
    expect(clampChatListLimit(Number.NaN)).toBe(50);
    expect(clampChatListLimit(0)).toBe(1);
    expect(clampChatListLimit(500)).toBe(100);
    expect(clampChatListLimit(12.9)).toBe(12);
  });
});
