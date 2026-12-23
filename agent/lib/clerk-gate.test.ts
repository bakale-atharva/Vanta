import { describe, expect, it, vi } from "vitest";
import { routeAuth } from "eve/channels/auth";
import {
  createEveGateAuth,
  getAuthorizedParties,
  type AuthenticateClerkRequest,
  type ClerkRequestState,
} from "./clerk-gate";

const PRO_AUTH = {
  isAuthenticated: true,
  userId: "user_pro",
  has: ({ plan }: { plan: string }) => plan === "pro",
};

const FREE_AUTH = {
  isAuthenticated: true,
  userId: "user_free",
  has: () => false,
};

function authenticatedState(auth: typeof PRO_AUTH): ClerkRequestState {
  return {
    status: "signed-in",
    toAuth: () => auth,
  };
}

function createGate(
  authenticateRequest: AuthenticateClerkRequest,
  authorizedParties: string[] = ["http://localhost:3000"],
) {
  return createEveGateAuth({
    authorizedParties,
    authenticateRequest,
  });
}

describe("getAuthorizedParties", () => {
  it("uses explicit comma-separated origins when configured", () => {
    expect(
      getAuthorizedParties(
        {
          CLERK_AUTHORIZED_PARTIES:
            "https://vanta.example.com/app, http://localhost:4000",
          NEXT_PUBLIC_APP_URL: "https://ignored.example.com",
        },
        "production",
      ),
    ).toEqual(["https://vanta.example.com", "http://localhost:4000"]);
  });

  it("derives origins from app and Vercel URLs", () => {
    expect(
      getAuthorizedParties(
        {
          NEXT_PUBLIC_APP_URL: "https://vanta.example.com/path",
          VERCEL_PROJECT_PRODUCTION_URL: "vanta-prod.vercel.app",
          VERCEL_URL: "vanta-preview.vercel.app",
        },
        "production",
      ),
    ).toEqual([
      "https://vanta.example.com",
      "https://vanta-prod.vercel.app",
      "https://vanta-preview.vercel.app",
    ]);
  });

  it("allows localhost only outside production", () => {
    expect(getAuthorizedParties({ PORT: "3000" }, "development")).toEqual([
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ]);
    expect(getAuthorizedParties({ PORT: "3000" }, "production")).toEqual([]);
  });

  it("uses the Next app origin when Eve overrides PORT", () => {
    expect(
      getAuthorizedParties(
        {
          PORT: "52021",
          __NEXT_PRIVATE_ORIGIN: "http://localhost:3000",
        },
        "development",
      ),
    ).toEqual(["http://localhost:3000", "http://127.0.0.1:3000"]);
  });
});

describe("createEveGateAuth", () => {
  it("returns null for signed-out requests with no credentials", async () => {
    const authenticateRequest = vi.fn<AuthenticateClerkRequest>();
    const gate = createGate(authenticateRequest);

    await expect(gate(new Request("http://localhost/eve/v1/info"))).resolves.toBeNull();
    expect(authenticateRequest).not.toHaveBeenCalled();

    const response = await routeAuth(
      new Request("http://localhost/eve/v1/info"),
      gate,
    );
    expect(response).toBeInstanceOf(Response);
    expect((response as Response).status).toBe(401);
  });

  it("rejects an invalid bearer token with 401", async () => {
    const authenticateRequest = vi.fn<AuthenticateClerkRequest>(
      async () => ({ status: "signed-out" }),
    );
    const gate = createGate(authenticateRequest);

    const response = await routeAuth(
      new Request("http://localhost/eve/v1/info", {
        headers: { authorization: "Bearer not-a-valid-token" },
      }),
      gate,
    );

    expect(response).toBeInstanceOf(Response);
    expect((response as Response).status).toBe(401);
    expect(authenticateRequest).toHaveBeenCalledWith(expect.any(Request), {
      acceptsToken: "session_token",
      authorizedParties: ["http://localhost:3000"],
    });
  });

  it("rejects a thrown authentication error with 401", async () => {
    const authenticateRequest = vi.fn<AuthenticateClerkRequest>(async () => {
      throw new Error("token verification failed");
    });
    const gate = createGate(authenticateRequest);

    const response = await routeAuth(
      new Request("http://localhost/eve/v1/info", {
        headers: { authorization: "Bearer broken" },
      }),
      gate,
    );

    expect((response as Response).status).toBe(401);
  });

  it("rejects a signed-in user without Pro with 403", async () => {
    const authenticateRequest = vi.fn<AuthenticateClerkRequest>(
      async () => authenticatedState(FREE_AUTH),
    );
    const gate = createGate(authenticateRequest);

    const response = await routeAuth(
      new Request("http://localhost/eve/v1/info", {
        headers: { authorization: "Bearer free-token" },
      }),
      gate,
    );

    expect((response as Response).status).toBe(403);
  });

  it("accepts a Pro user and passes authorized parties to Clerk", async () => {
    const has = vi.fn(({ plan }: { plan: string }) => plan === "pro");
    const authenticateRequest = vi.fn<AuthenticateClerkRequest>(async () => ({
      status: "signed-in",
      toAuth: () => ({
        isAuthenticated: true,
        userId: "user_pro",
        has,
      }),
    }));
    const gate = createGate(authenticateRequest, ["https://vanta.example.com"]);

    const auth = await gate(
      new Request("http://localhost/eve/v1/info", {
        headers: { authorization: "Bearer pro-token" },
      }),
    );

    expect(auth).toEqual({
      attributes: { plan: "pro" },
      authenticator: "clerk",
      principalId: "user_pro",
      principalType: "user",
      subject: "user_pro",
    });
    expect(has).toHaveBeenCalledWith({ plan: "pro" });
    expect(authenticateRequest).toHaveBeenCalledWith(expect.any(Request), {
      acceptsToken: "session_token",
      authorizedParties: ["https://vanta.example.com"],
    });
  });

  it("detects Clerk session cookies as credentials", async () => {
    const authenticateRequest = vi.fn<AuthenticateClerkRequest>(
      async () => authenticatedState(PRO_AUTH),
    );
    const gate = createGate(authenticateRequest);

    await expect(
      gate(
        new Request("http://localhost/eve/v1/info", {
          headers: { cookie: "__client_uat=1; __session=session-token" },
        }),
      ),
    ).resolves.toMatchObject({ principalId: "user_pro" });
    expect(authenticateRequest).toHaveBeenCalledTimes(1);
  });

  it("does not let free or invalid users fall through to localDev", async () => {
    const localFallback = vi.fn(async () => ({
      attributes: { mode: "local" },
      authenticator: "local-dev",
      principalId: "local-dev",
      principalType: "user",
    }));

    const freeGate = createGate(
      vi.fn<AuthenticateClerkRequest>(async () => authenticatedState(FREE_AUTH)),
    );
    const freeResponse = await routeAuth(
      new Request("http://localhost/eve/v1/info", {
        headers: { authorization: "Bearer free-token" },
      }),
      [freeGate, localFallback],
    );
    expect((freeResponse as Response).status).toBe(403);
    expect(localFallback).not.toHaveBeenCalled();

    const invalidGate = createGate(
      vi.fn<AuthenticateClerkRequest>(async () => ({ status: "signed-out" })),
    );
    const invalidResponse = await routeAuth(
      new Request("http://localhost/eve/v1/info", {
        headers: { authorization: "Bearer invalid-token" },
      }),
      [invalidGate, localFallback],
    );
    expect((invalidResponse as Response).status).toBe(401);
    expect(localFallback).not.toHaveBeenCalled();

    const signedOutGate = createGate(
      vi.fn<AuthenticateClerkRequest>(async () => ({ status: "signed-out" })),
    );
    const localAuth = await routeAuth(
      new Request("http://localhost/eve/v1/info"),
      [signedOutGate, localFallback],
    );
    expect(localAuth).toMatchObject({ authenticator: "local-dev" });
    expect(localFallback).toHaveBeenCalledTimes(1);
  });

  it("fails closed when authorized parties are missing", async () => {
    const authenticateRequest = vi.fn<AuthenticateClerkRequest>();
    const gate = createGate(authenticateRequest, []);

    const response = await routeAuth(
      new Request("http://localhost/eve/v1/info", {
        headers: { authorization: "Bearer token" },
      }),
      gate,
    );

    expect((response as Response).status).toBe(401);
    expect(authenticateRequest).not.toHaveBeenCalled();
  });
});
