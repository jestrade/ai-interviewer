export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Teaching feedback on the candidate's previous answer (assistant messages only). */
  feedback?: string;
  timestamp: Date;
}
