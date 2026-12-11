import { getLlmSettings } from "../config.js";
import { createLlmClient } from "../llm/index.js";
import { getSystemPrompt, getFeedbackSystemPrompt } from "../data/prompts.js";

const feedbackSchema = (dimensionNames) => ({
  type: "array",
  items: {
    type: "object",
    properties: {
      dimension: { type: "string", enum: dimensionNames, description: "The dimension the question belongs to" },
      question: { type: "string", description: "The question asked" },
      answer: {
        type: "string",
        description: "The answer given by the candidate",
      },
      feedback: { type: "string", description: "The feedback for the answer" },
    },
    required: ["dimension", "question", "answer", "feedback"],
  },
});

const replySchema = {
  type: "object",
  properties: {
    feedback: { type: "string", description: "Teaching feedback on the candidate's last answer, empty when none" },
    text: { type: "string", description: "What the interviewer says or asks next" },
    followUp: { type: "boolean", description: "True only when text is a clarifying follow-up to an ambiguous answer" },
  },
  required: ["feedback", "text", "followUp"],
};

const llm = () => createLlmClient(getLlmSettings());

/**
 * `history` already contains the latest user turn; `audio` is optional base64 webm.
 * Returns `{ feedback, text, followUp, usage }`.
 */
export async function generateInterviewReply({ history, name, role, plan, questionsAsked, started, followUpAllowed, afterFollowUp, audio }) {
  const { data, usage } = await llm().generateJson({
    system: getSystemPrompt({ name, role, plan, questionsAsked, started, followUpAllowed, afterFollowUp }),
    text: JSON.stringify(history),
    audio,
    schema: replySchema,
  });
  const { feedback, text, followUp } = data;
  const isFollowUp = Boolean(followUp) && followUpAllowed;
  // No feedback without an answer to review, or while a follow-up is pending.
  const hasFeedback = questionsAsked > 0 && !isFollowUp;
  return { feedback: hasFeedback ? (feedback ?? "").trim() : "", text, followUp: isFollowUp, usage };
}

/** Returns `{ feedback, usage }`, where `feedback` is the per-question report. */
export async function generateFeedback(history, planNames) {
  const { data, usage } = await llm().generateJson({
    system: getFeedbackSystemPrompt(planNames),
    text: JSON.stringify(history),
    schema: feedbackSchema([...new Set(planNames)]),
  });
  return { feedback: data, usage };
}
