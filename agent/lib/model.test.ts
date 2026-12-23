import { describe, expect, it, vi, beforeEach } from "vitest";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import {
  assertFreeModelId,
  assertFreeModelIds,
  createFreeModel,
  FALLBACK_MODEL_IDS,
  FREE_MODEL_IDS,
  PRIMARY_MODEL_ID,
} from "./model";

vi.mock("@openrouter/ai-sdk-provider", () => ({
  createOpenRouter: vi.fn(() => {
    const provider = vi.fn((modelId: string, settings?: { models?: string[] }) => ({
      provider: "openrouter",
      modelId,
      settings,
      specificationVersion: "v4",
    }));
    return provider;
  }),
}));

const mockedCreateOpenRouter = vi.mocked(createOpenRouter);

describe("assertFreeModelId", () => {
  it("accepts free OpenRouter model IDs", () => {
    expect(assertFreeModelId("z-ai/glm-5.3:free")).toBe("z-ai/glm-5.3:free");
    expect(assertFreeModelId("google/gemma-4-31b-it:free")).toBe(
      "google/gemma-4-31b-it:free",
    );
  });

  it("rejects paid model IDs", () => {
    expect(() => assertFreeModelId("z-ai/glm-5.3")).toThrow(/:free/);
    expect(() => assertFreeModelId("openai/gpt-5")).toThrow(/:free/);
    expect(() => assertFreeModelId("anthropic/claude-sonnet-5")).toThrow(/:free/);
  });

  it("rejects malformed model IDs", () => {
    expect(() => assertFreeModelId("")).toThrow(/invalid/i);
    expect(() => assertFreeModelId(":free")).toThrow(/invalid/i);
    expect(() => assertFreeModelId("z-ai/:free")).toThrow(/invalid/i);
    expect(() => assertFreeModelId(" z-ai/glm-5.3:free")).toThrow(/invalid/i);
    expect(() => assertFreeModelId("z-ai/glm-5.3:free ")).toThrow(/invalid/i);
    expect(() => assertFreeModelId("z-ai/glm 5.3:free")).toThrow(/invalid/i);
  });
});

describe("assertFreeModelIds", () => {
  it("accepts a list of free model IDs", () => {
    expect(() => assertFreeModelIds(FREE_MODEL_IDS)).not.toThrow();
  });

  it("rejects a paid model anywhere in the list", () => {
    expect(() =>
      assertFreeModelIds(["z-ai/glm-5.3:free", "openai/gpt-5"]),
    ).toThrow(/:free/);
  });
});

describe("free model configuration", () => {
  it("starts with the expected free model and has free fallbacks", () => {
    expect(PRIMARY_MODEL_ID).toBe("z-ai/glm-5.3:free");
    expect(FALLBACK_MODEL_IDS.length).toBeGreaterThan(0);
    for (const modelId of FREE_MODEL_IDS) {
      expect(modelId.endsWith(":free")).toBe(true);
    }
    expect(new Set(FREE_MODEL_IDS).size).toBe(FREE_MODEL_IDS.length);
  });
});

describe("createFreeModel", () => {
  beforeEach(() => {
    mockedCreateOpenRouter.mockClear();
  });

  it("passes the primary model and fallbacks to OpenRouter", () => {
    const model = createFreeModel({ apiKey: "test-key" });

    expect(mockedCreateOpenRouter).toHaveBeenCalledWith({
      apiKey: "test-key",
      appName: "Vanta",
    });
    expect(model).toMatchObject({
      provider: "openrouter",
      modelId: PRIMARY_MODEL_ID,
      settings: { models: [...FALLBACK_MODEL_IDS] },
    });
  });

  it("refuses a paid primary model before creating a provider", () => {
    expect(() =>
      createFreeModel({ primary: "openai/gpt-5", apiKey: "test-key" }),
    ).toThrow(/:free/);
    expect(mockedCreateOpenRouter).not.toHaveBeenCalled();
  });

  it("refuses a paid fallback model before creating a provider", () => {
    expect(() =>
      createFreeModel({
        fallbacks: ["z-ai/glm-5.3:free", "openai/gpt-5"],
        apiKey: "test-key",
      }),
    ).toThrow(/:free/);
    expect(mockedCreateOpenRouter).not.toHaveBeenCalled();
  });

  it("refuses a fallback that repeats the primary model", () => {
    expect(() =>
      createFreeModel({
        fallbacks: [PRIMARY_MODEL_ID],
        apiKey: "test-key",
      }),
    ).toThrow(/repeat/i);
    expect(mockedCreateOpenRouter).not.toHaveBeenCalled();
  });
});
