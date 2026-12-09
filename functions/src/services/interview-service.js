import { GoogleGenAI } from "@google/genai";
import { GEMINI_API_KEY, getGeminiModel } from "../config.js";
import { getSystemPrompt, getFeedbackSystemPrompt } from "../data/prompts.js";

const feedbackSchema = (dimensionNames) => ({
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      dimension: { type: "STRING", enum: dimensionNames, description: "The dimension the question belongs to" },
      question: { type: "STRING", description: "The question asked" },
      answer: {
        type: "STRING",
        description: "The answer given by the candidate",
      },
      feedback: { type: "STRING", description: "The feedback for the answer" },
    },
    required: ["dimension", "question", "answer", "feedback"],
  },
});

const replySchema = {
  type: "OBJECT",
  properties: {
    feedback: { type: "STRING", description: "Teaching feedback on the candidate's last answer, empty when none" },
    text: { type: "STRING", description: "What the interviewer says or asks next" },
    followUp: { type: "BOOLEAN", description: "True only when text is a clarifying follow-up to an ambiguous answer" },
  },
  required: ["feedback", "text", "followUp"],
};

const client = () => new GoogleGenAI({ apiKey: GEMINI_API_KEY.value() });

/**
 * `history` already contains the latest user turn; `audio` is optional base64 webm.
 * Returns `{ feedback, text, followUp }`.
 */
export async function generateInterviewReply({ history, name, role, plan, questionsAsked, followUpAllowed, afterFollowUp, audio }) {
  const parts = [{ text: JSON.stringify(history) }];
  if (audio) parts.push({ inlineData: { mimeType: "audio/webm", data: audio } });

  const result = await client().models.generateContent({
    model: getGeminiModel(),
    contents: [{ role: "user", parts }],
    config: {
      systemInstruction: getSystemPrompt({ name, role, plan, questionsAsked, followUpAllowed, afterFollowUp }),
      responseMimeType: "application/json",
      responseSchema: replySchema,
    },
  });
  const { feedback, text, followUp } = JSON.parse(result.text);
  const isFollowUp = Boolean(followUp) && followUpAllowed;
  // No feedback without an answer to review, or while a follow-up is pending.
  const hasFeedback = questionsAsked > 0 && !isFollowUp;
  return { feedback: hasFeedback ? (feedback ?? "").trim() : "", text, followUp: isFollowUp };
}

export async function generateFeedback(history, planNames) {
  const result = await client().models.generateContent({
    model: getGeminiModel(),
    contents: JSON.stringify(history),
    config: {
      systemInstruction: getFeedbackSystemPrompt(planNames),
      responseMimeType: "application/json",
      responseSchema: feedbackSchema([...new Set(planNames)]),
    },
  });
  return JSON.parse(result.text);
}
