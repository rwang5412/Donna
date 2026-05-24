export type SOLStatus = "clear" | "borderline" | "expired";

export type Recommendation = "take" | "pass" | "review";

export type HumanDecision = "take" | "pass";

export type LiabilityStrength = "weak" | "moderate" | "strong";

export type ConflictStatus = "cleared" | "blocked";

export type AccrualRule = "incident_date" | "discovery_date";

export interface Comparable {
  matter_id: string;
  summary: string;
  practice_area: string;
  claim_type: string;
  jurisdiction: string;
  forum: string | null;
  won: boolean;
  outcome_amount: number;
  cost_to_service: number;
  contingency_rate: number;
  fee_model: string | null;
  similarity: number;
}

export interface EVBreakdown {
  expected_value: number;
  p_win: number;
  e_recovery: number;
  e_cost_to_service: number;
  contingency_rate: number;
  n_comparables: number;
  n_wins: number;
}

export interface ExtractedFacts {
  parties: string[] | null;
  adverse_parties: string[] | null;
  practice_area: string | null;
  claim_type: string | null;
  jurisdiction: string | null;
  forum: string | null;
  incident_date: string | null;
  discovery_date: string | null;
  claimed_amount: number | null;
  liability_strength: LiabilityStrength | null;
  fact_summary: string | null;
}

export interface CaseState extends ExtractedFacts {
  transcript: string;
  conflict_hit: boolean | null;
  conflict_match: string | null;
  conflict_status: ConflictStatus | null;
  sol_status: SOLStatus | null;
  sol_deadline: string | null;
  sol_days_remaining: number | null;
  accrual_rule: AccrualRule | null;
  accrual_date: string | null;
  comparables: Comparable[];
  expected_value: number | null;
  ev_breakdown: EVBreakdown | null;
  recommendation: Recommendation | null;
  rationale: string | null;
  risks: string[] | null;
  predicted_cohort: string | null;
  fee_model: string | null;
  contingency_rate: number | null;
  human_decision: HumanDecision | null;
  human_override: boolean;
  reviewer: string | null;
  reviewer_notes: string | null;
  terminal_reason: string | null;
  matter_ref: string | null;
}

export interface HumanReviewPayload {
  recommendation: Recommendation | null;
  expected_value: number | null;
  ev_breakdown: EVBreakdown | null;
  rationale: string | null;
  risks: string[];
  sol_status: SOLStatus | null;
  sol_deadline: string | null;
  sol_days_remaining: number | null;
  conflict_hit: boolean | null;
  conflict_match: string | null;
  terminal_reason: string | null;
  comparables_n: number;
}

export interface IntakeStartResponse {
  thread_id: string;
  status: "needs_review" | "completed";
  payload: HumanReviewPayload | null;
  state: CaseState;
}

export interface IntakeResumeRequest {
  thread_id: string;
  human_decision: HumanDecision;
  reviewer?: string;
  notes?: string;
}

export interface IntakeResumeResponse {
  thread_id: string;
  status: "completed";
  payload: null;
  state: CaseState;
}

export type ScenarioId = "clean" | "conflict" | "expired";

export type SampleFileName =
  | "clean_case.txt"
  | "conflict_case.txt"
  | "expired_case.txt";
