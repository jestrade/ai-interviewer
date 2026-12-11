import { defineInt, defineSecret, defineString } from "firebase-functions/params";

export const GEMINI_API_KEY = defineSecret("GEMINI_API_KEY");
const GEMINI_MODEL = defineString("GEMINI_MODEL", { default: "gemini-2.5-flash" });
// Thinking tokens are billed as output; 0 turns thinking off (not allowed on 2.5 Pro).
const GEMINI_THINKING_BUDGET = defineInt("GEMINI_THINKING_BUDGET", { default: 0 });
const OFFENSIVE_KEYWORDS = defineString("OFFENSIVE_KEYWORDS", { default: "" });
// Interviews each invited user may start per calendar month (UTC); 0 = unlimited. Admins are exempt.
const MONTHLY_INTERVIEW_LIMIT = defineInt("MONTHLY_INTERVIEW_LIMIT", { default: 10 });
export const getMonthlyInterviewLimit = () => MONTHLY_INTERVIEW_LIMIT.value();

export const REGION = "us-central1";
export const SESSION_TTL_MS = 60 * 60 * 1000; // 1 hour

// Which LLM answers the interview: "gemini" (default) or "ollama".
const LLM_PROVIDER = defineString("LLM_PROVIDER", { default: "gemini" });
const OLLAMA_BASE_URL = defineString("OLLAMA_BASE_URL", { default: "http://localhost:11434" });
const OLLAMA_MODEL = defineString("OLLAMA_MODEL", { default: "llama3.1" });

/** Settings for the selected provider only, so an unused Gemini key is never read. */
export const getLlmSettings = () => {
  const provider = LLM_PROVIDER.value().trim().toLowerCase();
  if (provider === "gemini") {
    return {
      provider,
      gemini: {
        apiKey: GEMINI_API_KEY.value(),
        model: GEMINI_MODEL.value(),
        thinkingBudget: GEMINI_THINKING_BUDGET.value(),
      },
    };
  }
  if (provider === "ollama") {
    return { provider, ollama: { baseUrl: OLLAMA_BASE_URL.value(), model: OLLAMA_MODEL.value() } };
  }
  return { provider };
};

export const getOffensiveKeywords = () =>
  OFFENSIVE_KEYWORDS.value()
    .split(",")
    .map((word) => word.trim().toLowerCase())
    .filter(Boolean);

const ADMIN_EMAIL = defineString("ADMIN_EMAIL", { default: "jesuestrada@gmail.com" });
export const getAdminEmail = () => ADMIN_EMAIL.value().trim().toLowerCase();
