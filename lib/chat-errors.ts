import {
  ClientError,
  ClientSessionStrandedError,
  SessionFailedError,
  SessionNotActiveError,
  TurnFailedError,
} from "eve/client";

export type ChatErrorKind =
  | "auth_expired"
  | "pro_required"
  | "daily_limit"
  | "session_expired"
  | "unknown";

export type ClassifiedChatError = {
  readonly kind: ChatErrorKind;
  readonly title: string;
  readonly message: string;
  readonly actionType?: "link" | "new_chat";
  readonly actionLabel?: string;
  readonly actionHref?: string;
  readonly supportId?: string;
  readonly hint?: string;
};

const RATE_LIMIT_RE =
  /free-models-per-day|rate[\s_-]*limit|too many requests|429|quota|daily limit/i;

const AUTH_EXPIRED_RE =
  /session unavailable|please sign in|authentication required|unauthorized/i;

const PRO_REQUIRED_RE = /pro[\s_-]*plan[\s_-]*required|vanta pro/i;

const SESSION_EXPIRED_RE =
  /session[\s_-]*expired|session[\s_-]*not[\s_-]*active|session[\s_-]*stranded/i;

function extractDetails(error: unknown): {
  readonly message: string;
  readonly code?: string;
  readonly supportId?: string;
  readonly hint?: string;
} {
  if (TurnFailedError.is(error) || SessionFailedError.is(error)) {
    return {
      message: error.info.message || error.message,
      code: error.info.code || error.code,
      supportId: error.info.id,
      hint: error.info.hint,
    };
  }

  if (ClientError.is(error)) {
    return {
      message: error.message,
      code: error.code,
    };
  }

  if (error instanceof Error) {
    return { message: error.message };
  }

  return { message: String(error || "An unexpected error occurred.") };
}

export function classifyChatError(error: unknown): ClassifiedChatError {
  const details = extractDetails(error);
  const combinedText = `${details.code ?? ""} ${details.message} ${details.hint ?? ""}`;

  if (
    (ClientError.is(error) &&
      (error.status === 401 ||
        error.code === "unauthorized" ||
        error.code === "authentication_required" ||
        error.code === "authentication_unavailable")) ||
    AUTH_EXPIRED_RE.test(combinedText)
  ) {
    return {
      kind: "auth_expired",
      title: "Sign-in expired",
      message:
        "Your authentication session has expired or is unavailable. Sign in again to continue.",
      actionType: "link",
      actionLabel: "Sign in again",
      actionHref: "/sign-in?redirect_url=/chat",
    };
  }

  if (
    (ClientError.is(error) &&
      (error.status === 403 ||
        error.code === "pro_plan_required" ||
        error.code === "forbidden")) ||
    PRO_REQUIRED_RE.test(combinedText)
  ) {
    return {
      kind: "pro_required",
      title: "Vanta Pro required",
      message:
        "Your account no longer has an active Vanta Pro plan. Upgrade to Pro to keep chatting.",
      actionType: "link",
      actionLabel: "Upgrade to Pro",
      actionHref: "/pricing",
    };
  }

  if (
    (ClientError.is(error) &&
      (error.status === 429 || error.code === "rate_limited")) ||
    RATE_LIMIT_RE.test(combinedText)
  ) {
    return {
      kind: "daily_limit",
      title: "Daily model limit reached",
      message:
        "Vanta uses OpenRouter's free tier, which shares a 50-request daily limit across all sessions. Please try again after the daily quota resets.",
    };
  }

  if (
    ClientSessionStrandedError.is(error) ||
    SessionNotActiveError.is(error) ||
    (ClientError.is(error) &&
      (error.status === 410 ||
        error.status === 404 ||
        error.code === "session_expired")) ||
    SESSION_EXPIRED_RE.test(combinedText)
  ) {
    return {
      kind: "session_expired",
      title: "Session expired",
      message:
        "This conversation session has expired or is no longer active on the server. Start a new chat to continue.",
      actionType: "new_chat",
      actionLabel: "Start a new chat",
    };
  }

  return {
    kind: "unknown",
    title: "Something went wrong",
    message: details.message || "Unable to complete the request.",
    supportId: details.supportId,
    hint: details.hint,
  };
}
