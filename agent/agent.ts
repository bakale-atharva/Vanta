import { defineAgent } from "eve";
import { createFreeModel, MODEL_CONTEXT_WINDOW_TOKENS } from "./lib/model";

export default defineAgent({
  model: createFreeModel(),
  modelContextWindowTokens: MODEL_CONTEXT_WINDOW_TOKENS,
  defaultTools: false,
  limits: {
    sessionUsage: ({ window }) =>
      window.inputTokens - window.cacheReadTokens >= 20_000 ||
      window.outputTokens >= 4_000,
  },
});
