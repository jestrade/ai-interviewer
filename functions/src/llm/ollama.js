/**
 * LLM client backed by an Ollama server (`/api/chat` with structured outputs).
 * Ollama models take text only, so audio input is rejected.
 */
export const createOllamaClient = ({ baseUrl, model, fetchImpl = fetch }) => ({
  async generateJson({ system, text, audio, schema }) {
    if (audio) throw new Error("Audio input is not supported with the Ollama provider");

    const response = await fetchImpl(`${baseUrl.replace(/\/+$/, "")}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        format: schema,
        messages: [
          { role: "system", content: system },
          { role: "user", content: text },
        ],
      }),
    });
    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(`Ollama request failed with ${response.status}: ${body}`);
    }
    const data = await response.json();
    return {
      data: JSON.parse(data.message.content),
      usage: { model, inputTokens: data.prompt_eval_count ?? 0, outputTokens: data.eval_count ?? 0, thinkingTokens: 0 },
    };
  },
});
