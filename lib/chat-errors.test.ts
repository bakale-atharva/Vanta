import {
  ClientError,
  ClientSessionStrandedError,
  SessionFailedError,
  SessionNotActiveError,
  TurnFailedError,
} from "eve/client";
import { describe, expect, it } from "vitest";
import { classifyChatError } from "./chat-errors";

describe("classifyChatError", () => {
  it("detects expired sign-in from ClientError 401 and token unavailability", () => {
    const unauthorized = new ClientError(
      401,
      JSON.stringify({
        ok: false,
        code: "authentication_required",
        error: "Sign in to continue.",
      }),
    );
    expect(classifyChatError(unauthorized)).toMatchObject({
      kind: "auth_expired",
      actionHref: "/sign-in?redirect_url=/chat",
      actionLabel: "Sign in again",
    });

    const missingToken = new Error("Session unavailable. Please sign in again.");
    expect(classifyChatError(missingToken)).toMatchObject({
      kind: "auth_expired",
      actionHref: "/sign-in?redirect_url=/chat",
    });
  });

  it("detects lost Pro entitlement from ClientError 403", () => {
    const lostPro = new ClientError(
      403,
      JSON.stringify({
        ok: false,
        code: "pro_plan_required",
        error: "A Vanta Pro subscription is required.",
      }),
    );
    expect(classifyChatError(lostPro)).toMatchObject({
      kind: "pro_required",
      actionHref: "/pricing",
      actionLabel: "Upgrade to Pro",
    });
  });

  it("detects OpenRouter daily limit from 429 or turn failure details", () => {
    const rateLimited = new ClientError(
      429,
      JSON.stringify({
        ok: false,
        code: "rate_limited",
        error: "Too many requests",
      }),
    );
    expect(classifyChatError(rateLimited)).toMatchObject({
      kind: "daily_limit",
    });

    const turnRateLimit = new TurnFailedError("turn_1", {
      code: "MODEL_CALL_FAILED",
      message: "Rate limit exceeded: free-models-per-day.",
      hint: "Retry after daily reset.",
    });
    const classified = classifyChatError(turnRateLimit);
    expect(classified.kind).toBe("daily_limit");
    expect(classified.message).toMatch(/daily/i);
  });

  it("detects expired, inactive, and stranded sessions", () => {
    const expired = new ClientError(
      410,
      JSON.stringify({
        ok: false,
        code: "session_expired",
        error: "Session expired",
      }),
    );
    expect(classifyChatError(expired)).toMatchObject({
      kind: "session_expired",
      actionType: "new_chat",
    });

    const notActive = new SessionNotActiveError({
      retryable: false,
    });
    expect(classifyChatError(notActive)).toMatchObject({
      kind: "session_expired",
      actionType: "new_chat",
    });

    const stranded = new ClientSessionStrandedError(
      409,
      JSON.stringify({
        ok: false,
        code: "session_stranded",
        error: "Stranded",
      }),
      undefined,
      { eveVersion: "1.24.0" },
    );
    expect(classifyChatError(stranded)).toMatchObject({
      kind: "session_expired",
      actionType: "new_chat",
    });

    const notFound = new ClientError(
      404,
      JSON.stringify({
        ok: false,
        code: "http_error",
        error: "Not found",
      }),
    );
    expect(classifyChatError(notFound)).toMatchObject({
      kind: "session_expired",
      actionType: "new_chat",
    });
  });

  it("surfaces support ID and hint for generic TurnFailedError or SessionFailedError", () => {
    const sessionFailed = new SessionFailedError({
      code: "INTERNAL_ERROR",
      message: "Upstream provider returned an unexpected error.",
      id: "err_abc123",
      hint: "Try starting a new chat.",
    });
    const classified = classifyChatError(sessionFailed);
    expect(classified).toMatchObject({
      kind: "unknown",
      supportId: "err_abc123",
      hint: "Try starting a new chat.",
    });
    expect(classified.message).toContain("Upstream provider");
  });
});
