import { QUESTIONS_PER_DIMENSION, getDimensions } from "./dimensions.js";

/**
 * The interview plan is the list of dimension indexes in the order their
 * questions are asked: dimensions follow the order shown on screen, and each
 * one is finished (QUESTIONS_PER_DIMENSION questions) before the next starts.
 */
export const createQuestionPlan = (role) =>
  getDimensions(role).flatMap((_, index) => Array(QUESTIONS_PER_DIMENSION).fill(index));

/** How many questions of each dimension were asked among the first `asked` of the plan. */
const countsAfter = (plan, dimensionCount, asked) => {
  const counts = Array(dimensionCount).fill(0);
  plan.slice(0, asked).forEach((index) => (counts[index] += 1));
  return counts;
};

/**
 * Pure state of the interview: what to ask next, given whether the candidate
 * has confirmed they are ready (`started`) and how many planned questions were
 * already asked. The server decides this, so the model cannot skip a dimension
 * or ask more than its share. Follow-ups never advance it.
 */
export const planTurn = (role, plan, questionsAsked = 0, { started = true } = {}) => {
  const dimensions = getDimensions(role);
  const total = plan.length;

  // The opening turn only welcomes the candidate and asks whether they are ready.
  if (!started) return { kind: "welcome", total, followUpAllowed: false };

  if (questionsAsked >= total) return { kind: "closing", total };

  const dimensionIndex = plan[questionsAsked];
  const counts = countsAfter(plan, dimensions.length, questionsAsked + 1);
  return {
    kind: "question",
    number: questionsAsked + 1,
    total,
    dimension: dimensions[dimensionIndex],
    dimensionIndex,
    questionInDimension: counts[dimensionIndex],
    isNewArea: questionsAsked === 0 || plan[questionsAsked - 1] !== dimensionIndex,
    // A follow-up needs an answer to react to and may not follow another follow-up.
    followUpAllowed: questionsAsked > 0,
  };
};

/** What the client may show once `questionsAsked` planned questions were asked. */
export const toProgress = (role, plan, questionsAsked) => {
  if (questionsAsked < 1) return null;
  const dimensions = getDimensions(role);
  const dimensionIndex = plan[questionsAsked - 1];
  const counts = countsAfter(plan, dimensions.length, questionsAsked);
  return {
    dimensions: dimensions.map((d) => d.name),
    dimension: dimensions[dimensionIndex].name,
    dimensionIndex: dimensionIndex + 1,
    questionCounts: counts,
    questionInDimension: counts[dimensionIndex],
    questionsPerDimension: QUESTIONS_PER_DIMENSION,
    number: questionsAsked,
    total: plan.length,
  };
};
