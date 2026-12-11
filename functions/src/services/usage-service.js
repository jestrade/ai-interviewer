import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { COLLECTIONS } from "../constants.js";

const TOKEN_FIELDS = ["inputTokens", "outputTokens", "thinkingTokens"];

const increments = (usage) => ({
  calls: FieldValue.increment(1),
  ...Object.fromEntries(TOKEN_FIELDS.map((field) => [field, FieldValue.increment(usage[field] ?? 0)])),
});

/**
 * Firestore update that adds one LLM call to an interview's totals, overall and
 * per operation ("reply", "feedback"). Merged into `llmUsage/{sessionId}`, which
 * outlives the session document so costs can be measured afterwards.
 */
export const toUsageUpdate = ({ email, role, operation, usage }) => ({
  email,
  ...(role ? { role } : {}),
  model: usage.model,
  updatedAt: new Date().toISOString(),
  ...increments(usage),
  operations: { [operation]: increments(usage) },
});

/** Records the tokens of one LLM call. Never throws: a failed record must not break the interview. */
export async function recordLlmUsage({ sessionId, email, role, operation, usage }) {
  if (!usage) return;
  logger.info("llm usage", { sessionId, operation, ...usage });
  try {
    await getFirestore()
      .collection(COLLECTIONS.llmUsage)
      .doc(sessionId)
      .set(toUsageUpdate({ email, role, operation, usage }), { merge: true });
  } catch (error) {
    logger.error("Failed to record LLM usage", error);
  }
}
