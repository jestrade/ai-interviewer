export const INTERVIEW_STATUS = {
  IN_PROGRESS: "IN_PROGRESS",
  ENDED: "ENDED",
};

export const END_INTERVIEW_RESPONSES = [
  "end interview",
  "end the interview",
  "end the session",
  "end the conversation",
  "end the interview session",
  "conclude the interview",
  "interview is concluded",
  "interview has ended",
];

export const CODES = {
  END_INTERVIEW: "end-interview",
  CREATE_USER: "create-user",
  ERROR: "error",
};

export const COLLECTIONS = {
  users: "users",
  interviews: "interviews",
  sessions: "sessions",
  audits: "audits",
  invitations: "invitations",
  llmUsage: "llmUsage",
};

export const AUDIT_REASONS = {
  ai: "AI detection",
  userRequest: "User request",
  offensiveLanguage: "Offensive language",
};
