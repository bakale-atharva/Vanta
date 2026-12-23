import { createOpenRouter } from "@openrouter/ai-sdk-provider";

export const FREE_MODEL_SUFFIX = ":free";

export const PRIMARY_MODEL_ID = "z-ai/glm-5.3:free";

export const FALLBACK_MODEL_IDS = [
  "nvidia/nemotron-3.5-super-vl:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "particle-ai/particle-1:free",
] as const;

export const FREE_MODEL_IDS = [PRIMARY_MODEL_ID, ...FALLBACK_MODEL_IDS] as const;

export const MODEL_CONTEXT_WINDOW_TOKENS = 1_000_000;

export function assertFreeModelId(modelId: string): string {
  if (
    typeof modelId !== "string" ||
    modelId.length === 0 ||
    modelId !== modelId.trim() ||
    /\s/.test(modelId)
  ) {
    throw new Error(
      `Refusing invalid OpenRouter model ID ${JSON.stringify(modelId)}: model IDs must be non-empty and contain no whitespace.`,
    );
  }

  if (!modelId.endsWith(FREE_MODEL_SUFFIX)) {
    throw new Error(
      `Refusing non-free OpenRouter model "${modelId}": model IDs must end in "${FREE_MODEL_SUFFIX}".`,
    );
  }

  const prefix = modelId.slice(0, -FREE_MODEL_SUFFIX.length);
  if (prefix.length === 0 || prefix.endsWith("/")) {
    throw new Error(
      `Refusing invalid OpenRouter model ID "${modelId}": model IDs must include a model name before "${FREE_MODEL_SUFFIX}".`,
    );
  }

  return modelId;
}

export function assertFreeModelIds(modelIds: readonly string[]): void {
  for (const modelId of modelIds) {
    assertFreeModelId(modelId);
  }
}

export type FreeModelOptions = {
  readonly primary?: string;
  readonly fallbacks?: readonly string[];
  readonly apiKey?: string;
};

export function createFreeModel(options: FreeModelOptions = {}) {
  const primary = assertFreeModelId(options.primary ?? PRIMARY_MODEL_ID);
  const fallbacks = (options.fallbacks ?? FALLBACK_MODEL_IDS).map((modelId) =>
    assertFreeModelId(modelId),
  );

  if (fallbacks.includes(primary)) {
    throw new Error(
      `Refusing OpenRouter fallback list: fallback models must not repeat the primary model "${primary}".`,
    );
  }

  const openrouter = createOpenRouter({
    apiKey: options.apiKey ?? process.env.OPENROUTER_API_KEY,
    appName: "Vanta",
  });

  return openrouter(
    primary,
    fallbacks.length > 0 ? { models: fallbacks } : undefined,
  );
}
