import { QUESTIONS_PER_DIMENSION, ROLE_DIMENSIONS, getDimensions } from "../src/data/dimensions.js";
import { createQuestionPlan, planTurn, toProgress } from "../src/data/interview-plan.js";
import { getSystemPrompt } from "../src/data/prompts.js";

// Keep in sync with ROLE_GROUPS in client/src/lib/constants.ts.
const CLIENT_ROLES = [
  "junior-software-engineer", "mid-software-engineer", "senior-software-engineer", "staff-software-engineer",
  "project-manager", "senior-project-manager", "program-manager", "senior-program-manager",
  "director", "senior-director", "vp", "senior-vp", "ceo",
  "quality-assurance-and-quality-control-engineer", "project-coordinator", "certified-inspector",
  "protective-coatings-inspector",
];

describe("role dimensions", () => {
  it.each(CLIENT_ROLES)("%s has five distinct dimensions", (role) => {
    const dims = ROLE_DIMENSIONS[role];
    expect(dims).toHaveLength(5);
    expect(new Set(dims.map((d) => d.id)).size).toBe(5);
    expect(new Set(dims.map((d) => d.name)).size).toBe(5);
  });

  it("falls back to five default dimensions for an unknown role", () => {
    expect(getDimensions("unknown")).toHaveLength(5);
  });
});

describe("createQuestionPlan", () => {
  it.each(CLIENT_ROLES)("%s asks exactly four questions per dimension", (role) => {
    const plan = createQuestionPlan(role);
    expect(plan).toHaveLength(20);
    for (let i = 0; i < 5; i++) {
      expect(plan.filter((index) => index === i)).toHaveLength(QUESTIONS_PER_DIMENSION);
    }
  });

  it("finishes each dimension before the next, in the listed order", () => {
    const plan = createQuestionPlan("ceo");
    expect(plan).toEqual(plan.map((_, i) => Math.floor(i / QUESTIONS_PER_DIMENSION)));
  });
});

describe("planTurn", () => {
  const role = "senior-software-engineer";
  const plan = createQuestionPlan(role);
  const dims = getDimensions(role);

  it("follows the plan, then closes", () => {
    plan.forEach((dimensionIndex, i) => {
      const turn = planTurn(role, plan, i);
      expect(turn).toMatchObject({ kind: "question", number: i + 1, total: 20 });
      expect(turn.dimension).toBe(dims[dimensionIndex]);
    });
    expect(planTurn(role, plan, 20)).toEqual({ kind: "closing", total: 20 });
  });

  it("opens with a welcome turn until the candidate is ready", () => {
    expect(planTurn(role, plan, 0, { started: false })).toEqual({ kind: "welcome", total: 20, followUpAllowed: false });
    expect(planTurn(role, plan, 0, { started: true }).kind).toBe("question");
  });

  it("allows follow-ups only after the first question", () => {
    expect(planTurn(role, plan, 0).followUpAllowed).toBe(false);
    expect(planTurn(role, plan, 1).followUpAllowed).toBe(true);
  });

  it("counts questions per dimension in the progress", () => {
    const progress = toProgress(role, plan, 20);
    expect(progress.questionCounts).toEqual([4, 4, 4, 4, 4]);
    expect(progress.dimensions).toEqual(dims.map((d) => d.name));
    expect(toProgress(role, plan, 0)).toBeNull();
  });
});

describe("getSystemPrompt", () => {
  const role = "senior-software-engineer";
  const plan = createQuestionPlan(role);

  it("greets, lists the areas and only checks readiness on the welcome turn", () => {
    const prompt = getSystemPrompt({ name: "Ana", role, plan, questionsAsked: 0, started: false });
    expect(prompt).toContain("Ana");
    expect(prompt).toContain("System design");
    expect(prompt).toContain("Are you ready to start?");
    expect(prompt).toContain("Do not ask any interview question yet");
    expect(prompt).not.toContain("planned question 1 of 20");
    expect(prompt).toContain("Follow-ups are not allowed");
  });

  it("starts the first question once the candidate has replied", () => {
    const prompt = getSystemPrompt({ name: "Ana", role, plan, questionsAsked: 0, started: true });
    expect(prompt).toContain("planned question 1 of 20");
    expect(prompt).toContain("replied to your readiness check");
    expect(prompt).not.toContain("Are you ready to start?");
  });

  it("offers a follow-up only when allowed", () => {
    expect(getSystemPrompt({ name: "Ana", role, plan, questionsAsked: 3, followUpAllowed: true })).toContain("ambiguous, vague or incomplete");
    expect(getSystemPrompt({ name: "Ana", role, plan, questionsAsked: 3 })).not.toContain("ambiguous, vague or incomplete");
  });

  it("tells the model to close after the last question", () => {
    expect(getSystemPrompt({ name: "Ana", role, plan, questionsAsked: 20 })).toContain("The interview has ended");
  });

  it("asks for teaching feedback once there is an answer, and not before", () => {
    expect(getSystemPrompt({ name: "Ana", role, plan, questionsAsked: 0 })).toContain("no answer to review yet");
    const prompt = getSystemPrompt({ name: "Ana", role, plan, questionsAsked: 2 });
    expect(prompt).toContain("expected answer");
    expect(prompt).not.toContain("no answer to review yet");
  });

  it("covers both answers after a follow-up", () => {
    const prompt = getSystemPrompt({ name: "Ana", role, plan, questionsAsked: 2, afterFollowUp: true });
    expect(prompt).toContain("previous turn was a follow-up");
  });
});
