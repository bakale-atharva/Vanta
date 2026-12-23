import { createClerkClient } from "@clerk/backend";
import { ForbiddenError, UnauthenticatedError } from "eve/channels/auth";
import type { EveAuthFn } from "eve/channels/eve";
import {
  PRO_PLAN,
  BEARER_CHALLENGE,
  UNAUTHENTICATED_ERROR_MESSAGE,
  PRO_PLAN_REQUIRED_MESSAGE,
} from "./clerk-constants";

export type ClerkGateEnvironment = Readonly<Record<string, string | undefined>>;

type ProEntitlementCheck = (params: { plan: string }) => boolean;

export type ClerkAuthObject = {
  readonly isAuthenticated: boolean;
  readonly userId: string | null;
  readonly has: ProEntitlementCheck;
};

export type ClerkRequestState =
  | {
      readonly status: "signed-in";
      readonly toAuth: () => ClerkAuthObject;
    }
  | {
      readonly status: "signed-out" | "handshake";
    };

export type AuthenticateClerkRequest = (
  request: Request,
  options: {
    readonly authorizedParties: string[];
    readonly acceptsToken: "session_token";
  },
) => Promise<ClerkRequestState>;

export type CreateEveGateAuthOptions = {
  readonly authorizedParties?: readonly string[];
  readonly authenticateRequest?: AuthenticateClerkRequest;
  readonly environment?: ClerkGateEnvironment;
};

function normalizeOrigin(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }

  try {
    const withProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const url = new URL(withProtocol);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

export function getAuthorizedParties(
  environment: ClerkGateEnvironment = process.env,
  nodeEnv: string | undefined = environment.NODE_ENV,
): string[] {
  const configured = (environment.CLERK_AUTHORIZED_PARTIES ?? "")
    .split(",")
    .map(normalizeOrigin)
    .filter((origin): origin is string => origin !== null);

  if (configured.length > 0) {
    return [...new Set(configured)];
  }

  const parties = new Set<string>();

  const add = (value: string | undefined) => {
    if (!value) {
      return;
    }
    const origin = normalizeOrigin(value);
    if (origin) {
      parties.add(origin);
    }
  };

  add(environment.NEXT_PUBLIC_APP_URL);
  add(environment.VERCEL_PROJECT_PRODUCTION_URL);
  add(environment.VERCEL_URL);

  if (nodeEnv !== "production") {
    const nextOrigin = normalizeOrigin(environment.__NEXT_PRIVATE_ORIGIN ?? "");
    const nextUrl = nextOrigin ? new URL(nextOrigin) : null;
    if (nextOrigin) {
      add(nextOrigin);
    }

    const usesLoopbackNextOrigin =
      nextUrl?.hostname === "localhost" || nextUrl?.hostname === "127.0.0.1";
    const port = usesLoopbackNextOrigin
      ? nextUrl.port || (nextUrl.protocol === "https:" ? "443" : "80")
      : environment.PORT?.trim() || "3000";
    add(`http://localhost:${port}`);
    add(`http://127.0.0.1:${port}`);
  }

  return [...parties];
}

function hasCredentials(request: Request): boolean {
  const authorization = request.headers.get("authorization");
  if (authorization !== null && authorization.trim().length > 0) {
    return true;
  }

  const cookie = request.headers.get("cookie");
  if (!cookie) {
    return false;
  }

  return /(?:^|;\s*)__session[^=;\s]*=[^;]+/.test(cookie);
}

function createDefaultAuthenticateRequest(): AuthenticateClerkRequest {
  let client: ReturnType<typeof createClerkClient> | undefined;

  return async (request, options) => {
    client ??= createClerkClient({
      secretKey: process.env.CLERK_SECRET_KEY,
      publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
    });

    const state = await client.authenticateRequest(request, {
      acceptsToken: options.acceptsToken,
      authorizedParties: options.authorizedParties,
    });

    if (state.status !== "signed-in") {
      return { status: state.status };
    }

    return {
      status: "signed-in",
      toAuth: () => state.toAuth(),
    };
  };
}

function unauthorized(message = "Sign in to continue."): UnauthenticatedError {
  return new UnauthenticatedError({
    code: "authentication_required",
    message,
    challenges: BEARER_CHALLENGE,
  });
}

export function createEveGateAuth(
  options: CreateEveGateAuthOptions = {},
): EveAuthFn {
  const authorizedParties = [
    ...(options.authorizedParties ??
      getAuthorizedParties(options.environment ?? process.env)),
  ];
  const authenticateRequest =
    options.authenticateRequest ?? createDefaultAuthenticateRequest();

  return async (request) => {
    if (!hasCredentials(request)) {
      return null;
    }

    if (authorizedParties.length === 0) {
      throw new UnauthenticatedError({
        code: "authentication_unavailable",
        message: "Sign-in is not configured for this environment.",
        challenges: BEARER_CHALLENGE,
      });
    }

    let state: ClerkRequestState;
    try {
      state = await authenticateRequest(request, {
        acceptsToken: "session_token",
        authorizedParties,
      });
    } catch {
      throw unauthorized();
    }

    if (state.status !== "signed-in") {
      throw unauthorized();
    }

    const auth = state.toAuth();
    if (!auth.isAuthenticated || !auth.userId) {
      throw unauthorized();
    }

    if (!auth.has({ plan: PRO_PLAN })) {
      throw new ForbiddenError({
        code: "pro_plan_required",
        message: "A Vanta Pro subscription is required.",
        challenges: BEARER_CHALLENGE,
      });
    }

    return {
      attributes: { plan: PRO_PLAN },
      authenticator: "clerk",
      principalId: auth.userId,
      principalType: "user",
      subject: auth.userId,
    };
  };
}
