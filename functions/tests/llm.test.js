import { describe, expect, it, jest } from "@jest/globals";
import { createLlmClient } from "../src/llm/index.js";
import { createGeminiClient, toGeminiSchema } from "../src/llm/gemini.js";
import { createOllamaClient } from "../src/llm/ollama.js";

const schema = {
  type: "object",
  properties: { text: { type: "string", description: "type of reply" }, tags: { type: "array", items: { type: "string" } } },
  required: ["text"],
};

const okResponse = (content, counts = {}) => ({ ok: true, json: async () => ({ message: { content }, ...counts }) });

describe("createLlmClient", () => {
  it("returns a client with generateJson for each provider", () => {
    expect(typeof createLlmClient({ provider: "gemini", gemini: { apiKey: "k", model: "m" } }).generateJson).toBe("function");
    expect(typeof createLlmClient({ provider: "ollama", ollama: { baseUrl: "http://x", model: "m" } }).generateJson).toBe("function");
  });

  it("rejects an unknown provider", () => {
    expect(() => createLlmClient({ provider: "openai" })).toThrow(/Unknown LLM_PROVIDER "openai"/);
  });
});

describe("toGeminiSchema", () => {
  it("uppercases type names at every level and leaves other values alone", () => {
    expect(toGeminiSchema(schema)).toEqual({
      type: "OBJECT",
      properties: { text: { type: "STRING", description: "type of reply" }, tags: { type: "ARRAY", items: { type: "STRING" } } },
      required: ["text"],
    });
  });
});

describe("createGeminiClient", () => {
  const fakeGenAI = (response) => ({ models: { generateContent: jest.fn(async () => response) } });

  it("turns thinking off by default and returns the reply with its token usage", async () => {
    const genAI = fakeGenAI({
      text: '{"text":"Hi"}',
      usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 40, thoughtsTokenCount: 0 },
    });
    const client = createGeminiClient({ apiKey: "k", model: "gemini-2.5-flash-lite", genAI });

    const result = await client.generateJson({ system: "s", text: "[]", schema });

    expect(result).toEqual({
      data: { text: "Hi" },
      usage: { model: "gemini-2.5-flash-lite", inputTokens: 900, outputTokens: 40, thinkingTokens: 0 },
    });
    const [request] = genAI.models.generateContent.mock.calls[0];
    expect(request.model).toBe("gemini-2.5-flash-lite");
    expect(request.config.thinkingConfig).toEqual({ thinkingBudget: 0 });
  });

  it("passes a configured thinking budget and counts thinking tokens", async () => {
    const genAI = fakeGenAI({ text: "{}", usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, thoughtsTokenCount: 300 } });
    const client = createGeminiClient({ apiKey: "k", model: "m", thinkingBudget: 512, genAI });

    const { usage } = await client.generateJson({ system: "s", text: "t", schema });

    expect(genAI.models.generateContent.mock.calls[0][0].config.thinkingConfig).toEqual({ thinkingBudget: 512 });
    expect(usage.thinkingTokens).toBe(300);
  });

  it("reports zero tokens when Gemini sends no usage metadata", async () => {
    const client = createGeminiClient({ apiKey: "k", model: "m", genAI: fakeGenAI({ text: "{}" }) });
    const { usage } = await client.generateJson({ system: "s", text: "t", schema });
    expect(usage).toEqual({ model: "m", inputTokens: 0, outputTokens: 0, thinkingTokens: 0 });
  });
});

describe("createOllamaClient", () => {
  it("posts a non-streaming chat with the schema as format and parses the reply", async () => {
    const fetchImpl = jest.fn(async () => okResponse('{"text":"Hello"}', { prompt_eval_count: 120, eval_count: 15 }));
    const client = createOllamaClient({ baseUrl: "http://localhost:11434/", model: "llama3.1", fetchImpl });

    const result = await client.generateJson({ system: "be an interviewer", text: "[]", schema });

    expect(result).toEqual({
      data: { text: "Hello" },
      usage: { model: "llama3.1", inputTokens: 120, outputTokens: 15, thinkingTokens: 0 },
    });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("http://localhost:11434/api/chat");
    expect(JSON.parse(init.body)).toEqual({
      model: "llama3.1",
      stream: false,
      format: schema,
      messages: [
        { role: "system", content: "be an interviewer" },
        { role: "user", content: "[]" },
      ],
    });
  });

  it("throws with the status and body when Ollama answers with an error", async () => {
    const fetchImpl = jest.fn(async () => ({ ok: false, status: 404, text: async () => 'model "x" not found' }));
    const client = createOllamaClient({ baseUrl: "http://localhost:11434", model: "x", fetchImpl });

    await expect(client.generateJson({ system: "s", text: "t", schema })).rejects.toThrow(/404: model "x" not found/);
  });

  it("rejects audio input without calling the server", async () => {
    const fetchImpl = jest.fn();
    const client = createOllamaClient({ baseUrl: "http://localhost:11434", model: "m", fetchImpl });

    await expect(client.generateJson({ system: "s", text: "t", audio: "AAAA", schema })).rejects.toThrow(/not supported/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
