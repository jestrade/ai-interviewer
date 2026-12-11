import { HttpsError } from "firebase-functions/v2/https";
import { logger } from "firebase-functions";
import {
  AUDIT_REASONS,
  CODES,
  COLLECTIONS,
  END_INTERVIEW_RESPONSES,
  INTERVIEW_STATUS,
} from "./constants.js";
import { getMonthlyInterviewLimit, getOffensiveKeywords } from "./config.js";
import { createAuditRecord } from "./services/audit-service.js";
import { reserveMonthlyInterview } from "./services/quota-service.js";
import { recordLlmUsage } from "./services/usage-service.js";
import {
  generateFeedback,
  generateInterviewReply,
} from "./services/interview-service.js";
import { createQuestionPlan, planTurn, toProgress } from "./data/interview-plan.js";
import Sessions from "./services/session-service.js";
import { requireAccess, requireAdmin, identify, normalizeEmail } from "./access.js";
import { invite, listInvitees, revoke } from "./services/invitation-service.js";
import { recordInterviewAttempt, upsertUser } from "./services/user-service.js";

const endResponse = (text) => ({ text, code: CODES.END_INTERVIEW });

const requireString = (value, field) => {
  if (typeof value !== "string" || !value.trim()) {
    throw new HttpsError("invalid-argument", `${field} is required`);
  }
  return value;
};

/** Loads the session or fails; also slides its expiry (was `extractSession`). */
const loadSession = async (sessionId, email) => {
  requireString(sessionId, "sessionId");
  const session = await Sessions.getSession(sessionId);
  if (!session || session.email !== email) {
    throw new HttpsError("not-found", "Session not found or expired");
  }
  await Sessions.extendSession(sessionId);
  return session;
};

/** Returns an end-of-interview response when the session cannot continue (was `checkSession`). */
const sessionBlocker = (session) => {
  if (session.interviewStatus === INTERVIEW_STATUS.ENDED) return "Interview has ended";
  if (!session.interviewHistory) return "History missing";
  if (!session.role) return "Role missing";
  return null;
};

const wrap = (name, fn) => async (request) => {
  try {
    return await fn(request.data ?? {}, request);
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    logger.error(`${name} failed`, error);
    throw new HttpsError("internal", `Failed in ${name}`);
  }
};

export const wakeup = wrap("wakeup", async () => ({ message: "wakeup", success: true }));

/** Who am I and may I use the app? Never throws for uninvited users. */
export const whoami = wrap("whoami", async (_data, request) => {
  const { email, isAdmin, allowed } = await identify(request);
  return { email, isAdmin, allowed };
});

export const init = wrap("init", async ({ role }, request) => {
  const { email, name, isAdmin } = await requireAccess(request);
  requireString(role, "role");
  await reserveMonthlyInterview({ email, isAdmin, limit: getMonthlyInterviewLimit() });
  const sessionId = await Sessions.createSession(email, role);
  await recordInterviewAttempt({ email, name, role });
  await createAuditRecord({
    action: "init",
    collection: COLLECTIONS.interviews,
    user: { email, role },
  });
  return { message: "Session started", success: true, sessionId, isAdmin };
});

export const createUserHandler = wrap("createUser", async ({ name }, request) => {
  const caller = await requireAccess(request);
  const user = await upsertUser({ email: caller.email, name: name || caller.name });
  return { success: true, user };
});

export const sendMessage = wrap("sendMessage", async ({ sessionId, message, audio }, request) => {
  const { email, name } = await requireAccess(request);
  const session = await loadSession(sessionId, email);

  const blocked = sessionBlocker(session);
  if (blocked) return endResponse(blocked);

  const userText = typeof message === "string" ? message : "";
  if (!userText && !audio) {
    throw new HttpsError("invalid-argument", "Missing audio or text input");
  }

  const normalized = userText.toLowerCase();
  if (getOffensiveKeywords().some((word) => normalized.includes(word))) {
    await createAuditRecord({
      action: "end",
      reason: AUDIT_REASONS.offensiveLanguage,
      collection: COLLECTIONS.interviews,
      user: { email: session.email, role: session.role },
    });
    await Sessions.logout(sessionId);
    return endResponse("Offensive language detected. The interview has ended.");
  }

  const withUserTurn = await Sessions.addToHistory(sessionId, {
    role: "user",
    parts: [{ text: userText }],
  });

  const questionsAsked = session.questionsAsked ?? 0;
  // Sessions created before question plans existed get one on their first turn.
  const plan = session.questionPlan ?? createQuestionPlan(session.role);
  if (!session.questionPlan) await Sessions.updateSession(sessionId, { questionPlan: plan });
  // Sessions created before the readiness check count as started once a question was asked.
  const started = session.started ?? questionsAsked > 0;
  const turn = planTurn(session.role, plan, questionsAsked, { started });
  const followUpAllowed = turn.followUpAllowed !== false && questionsAsked > 0 && !session.lastWasFollowUp;

  const { feedback, text: replyText, followUp, usage } = await generateInterviewReply({
    history: withUserTurn.interviewHistory,
    name,
    role: session.role,
    plan,
    questionsAsked,
    started,
    followUpAllowed,
    afterFollowUp: Boolean(session.lastWasFollowUp),
    audio,
  });
  await recordLlmUsage({ sessionId, email, role: session.role, operation: "reply", usage });

  await Sessions.addToHistory(sessionId, {
    role: "model",
    parts: [{ text: replyText }],
  });
  // A follow-up never counts: each dimension keeps exactly its planned questions.
  const newQuestionsAsked = !followUp && turn.kind === "question" ? questionsAsked + 1 : questionsAsked;
  await Sessions.updateSession(sessionId, {
    questionsAsked: newQuestionsAsked,
    lastWasFollowUp: followUp,
    // Whatever the candidate says after the welcome starts the questions.
    started: true,
  });

  let code = null;
  // The closing turn always ends the interview, even if the model words it differently.
  if ((turn.kind === "closing" && !followUp) || END_INTERVIEW_RESPONSES.some((item) => replyText.includes(item))) {
    await createAuditRecord({
      action: "end",
      reason: AUDIT_REASONS.ai,
      collection: COLLECTIONS.interviews,
      user: { email: session.email, role: session.role },
    });
    await Sessions.endSession(sessionId);
    code = CODES.END_INTERVIEW;
  }

  return { text: replyText, answerFeedback: feedback, code, progress: toProgress(session.role, plan, newQuestionsAsked) };
});

export const endInterview = wrap("endInterview", async ({ sessionId }, request) => {
  const { email } = await requireAccess(request);
  const session = await loadSession(sessionId, email);
  await createAuditRecord({
    action: "end",
    reason: AUDIT_REASONS.userRequest,
    collection: COLLECTIONS.interviews,
    user: { email: session.email, role: session.role },
  });
  await Sessions.logout(sessionId);
  return endResponse("Interview ended.");
});

export const getFeedback = wrap("getFeedback", async ({ sessionId }, request) => {
  const { email } = await requireAccess(request);
  const session = await loadSession(sessionId, email);
  const { feedback, usage } = await generateFeedback(
    session.interviewHistoryForFeedback ?? [],
    session.feedbackPlan ?? []
  );
  await recordLlmUsage({ sessionId, email, operation: "feedback", usage });
  await createAuditRecord({
    action: "feedback",
    reason: AUDIT_REASONS.userRequest,
    collection: COLLECTIONS.interviews,
    user: { email: session.email, role: session.role },
  });
  return { feedback };
});

// ---- Admin ----

export const listInvitations = wrap("listInvitations", async (_data, request) => {
  await requireAdmin(request);
  return { invitations: await listInvitees() };
});

export const inviteUser = wrap("inviteUser", async ({ email }, request) => {
  const admin = await requireAdmin(request);
  const target = normalizeEmail(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
    throw new HttpsError("invalid-argument", "A valid email is required");
  }
  const { created } = await invite(target, admin.email);
  return { email: target, created };
});

export const revokeInvitation = wrap("revokeInvitation", async ({ email }, request) => {
  await requireAdmin(request);
  await revoke(normalizeEmail(email));
  return { success: true };
});
