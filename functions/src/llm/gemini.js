import { GoogleGenAI } from "@google/genai";

/** Gemini's `responseSchema` uses uppercase OpenAPI type names ("STRING", "OBJECT"). */
export const toGeminiSchema = (schema) => {
  if (Array.isArray(schema)) return schema.map(toGeminiSchema);
  if (!schema || typeof schema !== "object") return schema;
  return Object.fromEntries(
    Object.entries(schema).map(([key, value]) => [
      key,
      key === "type" && typeof value === "string" ? value.toUpperCase() : toGeminiSchema(value),
    ]),
  );
};

/** Maps Gemini's `usageMetadata` to the provider-neutral usage shape. */
export const toUsage = (model, metadata = {}) => ({
  model,
  inputTokens: metadata.promptTokenCount ?? 0,
  outputTokens: metadata.candidatesTokenCount ?? 0,
  thinkingTokens: metadata.thoughtsTokenCount ?? 0,
});

/**
 * LLM client backed by the Gemini API. Accepts optional base64 webm audio.
 * `thinkingBudget` caps the billed thinking tokens per call (0 turns thinking off).
 */
export const createGeminiClient = ({ apiKey, model, thinkingBudget = 0, genAI }) => ({
  async generateJson({ system, text, audio, schema }) {
    const parts = [{ text }];
    if (audio) parts.push({ inlineData: { mimeType: "audio/webm", data: audio } });

    const result = await (genAI ?? new GoogleGenAI({ apiKey })).models.generateContent({
      model,
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction: system,
        responseMimeType: "application/json",
        responseSchema: toGeminiSchema(schema),
        thinkingConfig: { thinkingBudget },
      },
    });
    return { data: JSON.parse(result.text), usage: toUsage(model, result.usageMetadata) };
  },
});
