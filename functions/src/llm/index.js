import { createGeminiClient } from "./gemini.js";
import { createOllamaClient } from "./ollama.js";

export const LLM_PROVIDERS = ["gemini", "ollama"];

/**
 * Picks the LLM client for `provider`. Every client exposes
 * `generateJson({ system, text, audio, schema })`, where `schema` is a JSON Schema
 * (lowercase types) and the result is the parsed JSON reply.
 */
export function createLlmClient({ provider, gemini, ollama }) {
  switch (provider) {
    case "gemini":
      return createGeminiClient(gemini);
    case "ollama":
      return createOllamaClient(ollama);
    default:
      throw new Error(`Unknown LLM_PROVIDER "${provider}". Use one of: ${LLM_PROVIDERS.join(", ")}`);
  }
}
