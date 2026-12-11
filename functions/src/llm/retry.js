import { logger } from "firebase-functions";

const RETRYABLE_STATUSES = new Set([429, 500, 503, 504]);

/** Overload, rate limit, transient server error, or a request that never got an answer. */
export const isTransientError = (error) =>
  RETRYABLE_STATUSES.has(error?.status) || (error instanceof TypeError && /fetch failed/i.test(error.message));

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Wraps an LLM client so `generateJson` is retried on transient errors, waiting
 * baseDelayMs, 2×, 4×… (plus up to 25% jitter) between attempts. Other errors,
 * and the last transient one, are thrown unchanged.
 */
export const withRetries = (client, { attempts = 4, baseDelayMs = 1000, sleep = defaultSleep, random = Math.random } = {}) => ({
  ...client,
  async generateJson(request) {
    for (let attempt = 1; ; attempt++) {
      try {
        return await client.generateJson(request);
      } catch (error) {
        if (attempt >= attempts || !isTransientError(error)) throw error;
        const delayMs = Math.round(baseDelayMs * 2 ** (attempt - 1) * (1 + random() * 0.25));
        logger.warn("LLM call failed, retrying", { attempt, delayMs, status: error.status, message: error.message });
        await sleep(delayMs);
      }
    }
  },
});
