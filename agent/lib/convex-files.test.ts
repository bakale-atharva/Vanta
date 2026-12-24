import { describe, expect, it, vi } from "vitest";
import {
  getConvexFilesConfig,
  listConvexFiles,
  readConvexFile,
  searchConvexFiles,
} from "./convex-files";
import { buildDummyFile, clampLimit } from "../../convex/files";
import {
  extractAgentSecret,
  requireAgentSecret,
  timingSafeEqual,
} from "../../convex/http";

const TEST_ENV = {
  NEXT_PUBLIC_CONVEX_SITE_URL: "https://example.convex.site/",
  AGENT_API_SECRET: "super-secret-value",
};

describe("getConvexFilesConfig", () => {
  it("normalizes trailing slashes and reads NEXT_PUBLIC_CONVEX_SITE_URL", () => {
    expect(getConvexFilesConfig(TEST_ENV)).toEqual({
      siteUrl: "https://example.convex.site",
      secret: "super-secret-value",
    });
  });

  it("falls back to CONVEX_SITE_URL", () => {
    expect(
      getConvexFilesConfig({
        CONVEX_SITE_URL: "https://fallback.convex.site",
        AGENT_API_SECRET: "abc",
      }),
    ).toEqual({
      siteUrl: "https://fallback.convex.site",
      secret: "abc",
    });
  });

  it("throws when Convex site URL or AGENT_API_SECRET is missing", () => {
    expect(() =>
      getConvexFilesConfig({ AGENT_API_SECRET: "abc" }),
    ).toThrow(/site URL/i);
    expect(() =>
      getConvexFilesConfig({ NEXT_PUBLIC_CONVEX_SITE_URL: "https://x.convex.site" }),
    ).toThrow(/AGENT_API_SECRET/i);
  });
});

describe("convex-files client helpers", () => {
  it("searches files with secret header and maps fields", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      new Response(
        JSON.stringify({
          results: [
            {
              _id: "file_1",
              title: "File 0001: Mitochondria Overview",
              category: "Science",
              tags: ["biology"],
              snippet: "The mitochondria is the powerhouse of the cell.",
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const out = await searchConvexFiles(
      { query: "mitochondria", category: "Science", limit: 5 },
      { fetchImpl, env: TEST_ENV },
    );

    expect(fetchImpl).toHaveBeenCalledWith(
      "https://example.convex.site/files/search",
      expect.objectContaining({
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-agent-secret": "super-secret-value",
        },
        body: JSON.stringify({
          query: "mitochondria",
          category: "Science",
          limit: 5,
        }),
      }),
    );
    expect(out.count).toBe(1);
    expect(out.results[0]).toEqual({
      id: "file_1",
      title: "File 0001: Mitochondria Overview",
      category: "Science",
      tags: ["biology"],
      snippet: "The mitochondria is the powerhouse of the cell.",
    });
    expect(out.note).toMatch(/untrusted data/i);
  });

  it("reads a file and throws on 404/401", async () => {
    const okFetch = vi.fn<typeof fetch>(async () =>
      new Response(
        JSON.stringify({
          file: {
            _id: "file_2",
            title: "File 0002: Boiling Point of Water",
            category: "Science",
            tags: ["chemistry"],
            content: "Pure water boils at 100 degrees Celsius.",
          },
        }),
        { status: 200 },
      ),
    );

    const doc = await readConvexFile(
      { fileId: "file_2" },
      { fetchImpl: okFetch, env: TEST_ENV },
    );
    expect(doc.title).toBe("File 0002: Boiling Point of Water");
    expect(doc.content).toContain("100 degrees Celsius");
    expect(doc.note).toMatch(/untrusted data/i);

    const unauthorizedFetch = vi.fn<typeof fetch>(async () =>
      new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }),
    );
    await expect(
      readConvexFile({ fileId: "file_2" }, { fetchImpl: unauthorizedFetch, env: TEST_ENV }),
    ).rejects.toThrow(/Unauthorized/);
  });

  it("lists files with optional category and limit", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      new Response(
        JSON.stringify({
          files: [
            {
              _id: "file_3",
              title: "File 0003: Earth Solar Orbit",
              category: "Science",
              tags: ["astronomy"],
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const out = await listConvexFiles(
      { category: "Science", limit: 10 },
      { fetchImpl, env: TEST_ENV },
    );
    expect(out.count).toBe(1);
    expect(out.files[0].id).toBe("file_3");
  });
});

describe("convex/files pure helpers", () => {
  it("clamps limits safely across edge cases", () => {
    expect(clampLimit(undefined, 10, 20)).toBe(10);
    expect(clampLimit(Number.NaN, 10, 20)).toBe(10);
    expect(clampLimit(Number.POSITIVE_INFINITY, 10, 20)).toBe(10);
    expect(clampLimit(0, 10, 20)).toBe(1);
    expect(clampLimit(-5, 10, 20)).toBe(1);
    expect(clampLimit(999, 10, 20)).toBe(20);
    expect(clampLimit(7.8, 10, 20)).toBe(7);
  });

  it("generates 750 deterministic dummy files with unique titles and valid categories", () => {
    const titles = new Set<string>();
    const categories = new Set<string>();

    for (let i = 0; i < 750; i++) {
      const doc = buildDummyFile(i);
      titles.add(doc.title);
      categories.add(doc.category);
      expect(doc.content.length).toBeGreaterThan(20);
      expect(doc.tags.length).toBeGreaterThan(0);
    }

    expect(titles.size).toBe(750);
    expect([...categories].sort()).toEqual([
      "Art",
      "Geography",
      "History",
      "Literature",
      "Math",
      "Science",
      "Technology",
    ]);

    expect(buildDummyFile(0)).toMatchObject({
      title: "File 0001: Mitochondria Overview",
      category: "Science",
    });
    expect(buildDummyFile(1)).toMatchObject({
      title: "File 0002: Boiling Point of Water",
      category: "Science",
    });
  });
});

describe("convex/http secret guards", () => {
  it("compares strings in constant-length manner", () => {
    expect(timingSafeEqual("abc", "abc")).toBe(true);
    expect(timingSafeEqual("abc", "abd")).toBe(false);
    expect(timingSafeEqual("abc", "abcd")).toBe(false);
    expect(timingSafeEqual("", "a")).toBe(false);
  });

  it("extracts secret from x-agent-secret or bearer authorization", () => {
    expect(
      extractAgentSecret(
        new Request("https://example.com", { headers: { "x-agent-secret": " s1 " } }),
      ),
    ).toBe("s1");
    expect(
      extractAgentSecret(
        new Request("https://example.com", { headers: { authorization: "Bearer s2" } }),
      ),
    ).toBe("s2");
    expect(extractAgentSecret(new Request("https://example.com"))).toBeNull();
  });

  it("returns 500 when expected secret is missing, 401 when missing/wrong, null when valid", async () => {
    const missingEnvRes = requireAgentSecret(new Request("https://example.com"), undefined);
    expect(missingEnvRes?.status).toBe(500);

    const missingHeaderRes = requireAgentSecret(new Request("https://example.com"), "secret");
    expect(missingHeaderRes?.status).toBe(401);

    const wrongHeaderRes = requireAgentSecret(
      new Request("https://example.com", { headers: { "x-agent-secret": "wrong" } }),
      "secret",
    );
    expect(wrongHeaderRes?.status).toBe(401);

    const validRes = requireAgentSecret(
      new Request("https://example.com", { headers: { "x-agent-secret": "secret" } }),
      "secret",
    );
    expect(validRes).toBeNull();
  });
});
