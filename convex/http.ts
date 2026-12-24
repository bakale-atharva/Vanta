import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";

const http = httpRouter();

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export function timingSafeEqual(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    const codeA = i < a.length ? a.charCodeAt(i) : 0;
    const codeB = i < b.length ? b.charCodeAt(i) : 0;
    diff |= codeA ^ codeB;
  }
  return diff === 0;
}

export function extractAgentSecret(request: Request): string | null {
  const header = request.headers.get("x-agent-secret");
  if (header && header.trim()) return header.trim();
  const auth = request.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    const token = auth.slice(7).trim();
    if (token) return token;
  }
  return null;
}

export function requireAgentSecret(
  request: Request,
  expected = process.env.AGENT_API_SECRET,
): Response | null {
  if (!expected) {
    return json({ error: "Server misconfigured: AGENT_API_SECRET is not set." }, 500);
  }
  const provided = extractAgentSecret(request);
  if (!provided || !timingSafeEqual(provided, expected)) {
    return json({ error: "Unauthorized" }, 401);
  }
  return null;
}

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const value = await request.json();
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return value as Record<string, unknown>;
    }
    return {};
  } catch {
    return {};
  }
}

function parseFiniteLimit(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

http.route({
  path: "/files/search",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const authError = requireAgentSecret(request);
    if (authError) return authError;

    const body = await readJsonBody(request);
    const query = typeof body.query === "string" ? body.query : "";
    const category = typeof body.category === "string" ? body.category : undefined;
    const limit = parseFiniteLimit(body.limit);

    const results = await ctx.runQuery(internal.files.searchFiles, {
      query,
      category,
      limit,
    });

    return json({ results });
  }),
});

http.route({
  path: "/files/read",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const authError = requireAgentSecret(request);
    if (authError) return authError;

    const body = await readJsonBody(request);
    const fileId = typeof body.fileId === "string" ? body.fileId.trim() : "";
    if (!fileId) {
      return json({ error: "fileId is required" }, 400);
    }

    const file = await ctx.runQuery(internal.files.readFile, { fileId });
    if (!file) {
      return json({ error: "File not found" }, 404);
    }
    return json({ file });
  }),
});

http.route({
  path: "/files/list",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const authError = requireAgentSecret(request);
    if (authError) return authError;

    const body = await readJsonBody(request);
    const category = typeof body.category === "string" ? body.category : undefined;
    const limit = parseFiniteLimit(body.limit);

    const files = await ctx.runQuery(internal.files.listFiles, {
      category,
      limit,
    });

    return json({ files });
  }),
});

http.route({
  path: "/files/stats",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const authError = requireAgentSecret(request);
    if (authError) return authError;

    const stats = await ctx.runQuery(internal.files.stats, {});
    return json(stats);
  }),
});

export default http;
