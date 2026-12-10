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

/** LLM client backed by the Gemini API. Accepts optional base64 webm audio. */
export const createGeminiClient = ({ apiKey, model }) => ({
  async generateJson({ system, text, audio, schema }) {
    const parts = [{ text }];
    if (audio) parts.push({ inlineData: { mimeType: "audio/webm", data: audio } });

    const result = await new GoogleGenAI({ apiKey }).models.generateContent({
      model,
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction: system,
        responseMimeType: "application/json",
        responseSchema: toGeminiSchema(schema),
      },
    });
    return JSON.parse(result.text);
  },
});
