import type { Recommendation } from "@/types/intake";

export type DecisionOutcome = "take" | "pass" | "flagged";

export interface DecisionLogEntry {
  id: string;
  thread_id: string;
  recorded_at: string;
  matter_ref: string | null;
  parties: string[] | null;
  adverse_parties: string[] | null;
  claim_type: string | null;
  jurisdiction: string | null;
  predicted_recommendation: Recommendation | null;
  predicted_ev: number | null;
  human_decision: DecisionOutcome;
  human_override: boolean;
  reviewer: string | null;
  reviewer_notes: string | null;
  terminal_reason: string | null;
}

export const DECISION_LOG_STORAGE_KEY = "donna-decision-log";
