import { describe, expect, it, jest } from "@jest/globals";
import { isTransientError, withRetries } from "../src/llm/retry.js";

const apiError = (status) => Object.assign(new Error(`status ${status}`), { status });
const ok = { data: { text: "Hi" }, usage: { model: "m", inputTokens: 1, outputTokens: 1, thinkingTokens: 0 } };

const clientFailing = (...errors) => {
  const generateJson = jest.fn(async () => {
    const error = errors.shift();
    if (error) throw error;
    return ok;
  });
  return { generateJson };
};

const options = (extra = {}) => ({ sleep: jest.fn(async () => {}), random: () => 0, ...extra });

describe("isTransientError", () => {
  it("retries overload, rate limit and network failures only", () => {
    expect([429, 500, 503, 504].every((status) => isTransientError(apiError(status)))).toBe(true);
    expect(isTransientError(new TypeError("fetch failed"))).toBe(true);
    expect(isTransientError(apiError(400))).toBe(false);
    expect(isTransientError(apiError(404))).toBe(false);
    expect(isTransientError(new SyntaxError("Unexpected token"))).toBe(false);
  });
});

describe("withRetries", () => {
  it("returns the first successful reply after transient failures, backing off exponentially", async () => {
    const client = clientFailing(apiError(503), apiError(429));
    const opts = options();

    await expect(withRetries(client, opts).generateJson({ text: "t" })).resolves.toEqual(ok);

    expect(client.generateJson).toHaveBeenCalledTimes(3);
    expect(client.generateJson).toHaveBeenCalledWith({ text: "t" });
    expect(opts.sleep.mock.calls.map(([ms]) => ms)).toEqual([1000, 2000]);
  });

  it("gives up after the last attempt and throws that error", async () => {
    const client = clientFailing(apiError(503), apiError(503), apiError(503), apiError(503));
    const opts = options();

    await expect(withRetries(client, opts).generateJson({})).rejects.toMatchObject({ status: 503 });
    expect(client.generateJson).toHaveBeenCalledTimes(4);
    expect(opts.sleep).toHaveBeenCalledTimes(3);
  });

  it("does not retry a request Gemini rejects", async () => {
    const client = clientFailing(apiError(400));
    const opts = options();

    await expect(withRetries(client, opts).generateJson({})).rejects.toMatchObject({ status: 400 });
    expect(client.generateJson).toHaveBeenCalledTimes(1);
    expect(opts.sleep).not.toHaveBeenCalled();
  });

  it("adds up to 25% jitter to each delay", async () => {
    const opts = options({ random: () => 1 });
    await withRetries(clientFailing(apiError(503)), opts).generateJson({});
    expect(opts.sleep).toHaveBeenCalledWith(1250);
  });
});
