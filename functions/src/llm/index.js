import { createGeminiClient } from "./gemini.js";
import { createOllamaClient } from "./ollama.js";
import { withRetries } from "./retry.js";

export const LLM_PROVIDERS = ["gemini", "ollama"];

/**
 * Picks the LLM client for `provider`. Every client exposes
 * `generateJson({ system, text, audio, schema })`, where `schema` is a JSON Schema
 * (lowercase types). It resolves to `{ data, usage }`: `data` is the parsed JSON reply and
 * `usage` is `{ model, inputTokens, outputTokens, thinkingTokens }` for that call.
 */
export function createLlmClient({ provider, gemini, ollama }) {
  switch (provider) {
    case "gemini":
      // Gemini answers 503 under high demand; those calls usually succeed seconds later.
      return withRetries(createGeminiClient(gemini));
    case "ollama":
      return createOllamaClient(ollama);
    default:
      throw new Error(`Unknown LLM_PROVIDER "${provider}". Use one of: ${LLM_PROVIDERS.join(", ")}`);
  }
}
