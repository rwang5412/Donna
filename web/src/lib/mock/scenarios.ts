import type {
  CaseState,
  Comparable,
  EVBreakdown,
  ExtractedFacts,
  HumanReviewPayload,
  IntakeStartResponse,
  ScenarioId,
} from "@/types/intake";
import { extractFactsFromTranscript } from "@/lib/mock/extract-from-transcript";
import { generateComparables } from "@/lib/mock/generate-comparables";
import { baseRecommendation, computeEv } from "@/lib/mock/valuation";

const conflictComparables: Comparable[] = [
  {
    matter_id: "M-02001",
    summary: "Surgical malpractice with bowel perforation; high damages.",
    practice_area: "medical_malpractice",
    claim_type: "surgical_error",
    jurisdiction: "New York",
    forum: "New York Supreme Court",
    won: true,
    outcome_amount: 890000,
    cost_to_service: 68000,
    contingency_rate: 0.33,
    fee_model: "contingency",
    similarity: 0.88,
  },
  {
    matter_id: "M-01844",
    summary: "Hospital negligence; sepsis following routine procedure.",
    practice_area: "medical_malpractice",
    claim_type: "surgical_error",
    jurisdiction: "New York",
    forum: "New York Supreme Court",
    won: false,
    outcome_amount: 0,
    cost_to_service: 52000,
    contingency_rate: 0.33,
    fee_model: "contingency",
    similarity: 0.84,
  },
  {
    matter_id: "M-01602",
    summary: "Post-operative complication; mixed liability.",
    practice_area: "medical_malpractice",
    claim_type: "surgical_error",
    jurisdiction: "New York",
    forum: "Kings County Supreme Court",
    won: true,
    outcome_amount: 425000,
    cost_to_service: 45000,
    contingency_rate: 0.33,
    fee_model: "contingency",
    similarity: 0.79,
  },
];

const conflictEvBreakdown: EVBreakdown = {
  expected_value: 0,
  p_win: 0,
  e_recovery: 0,
  e_cost_to_service: 0,
  contingency_rate: 0.33,
  n_comparables: 0,
  n_wins: 0,
};

const expiredComparables: Comparable[] = [
  {
    matter_id: "M-00712",
    summary: "Slip and fall at retail store; rotator cuff tear.",
    practice_area: "premises_liability",
    claim_type: "slip_and_fall",
    jurisdiction: "California",
    forum: "Los Angeles Superior Court",
    won: true,
    outcome_amount: 95000,
    cost_to_service: 8200,
    contingency_rate: 0.33,
    fee_model: "contingency",
    similarity: 0.93,
  },
  {
    matter_id: "M-00589",
    summary: "Wet floor premises claim; shoulder injury.",
    practice_area: "premises_liability",
    claim_type: "slip_and_fall",
    jurisdiction: "California",
    forum: "Los Angeles Superior Court",
    won: true,
    outcome_amount: 72000,
    cost_to_service: 7100,
    contingency_rate: 0.33,
    fee_model: "contingency",
    similarity: 0.86,
  },
  {
    matter_id: "M-00421",
    summary: "Grocery store fall; moderate soft tissue injuries.",
    practice_area: "premises_liability",
    claim_type: "slip_and_fall",
    jurisdiction: "California",
    forum: "Orange County Superior Court",
    won: false,
    outcome_amount: 0,
    cost_to_service: 5400,
    contingency_rate: 0.33,
    fee_model: "contingency",
    similarity: 0.81,
  },
];

const expiredEvBreakdown: EVBreakdown = {
  expected_value: 0,
  p_win: 0,
  e_recovery: 0,
  e_cost_to_service: 0,
  contingency_rate: 0.33,
  n_comparables: 0,
  n_wins: 0,
};

function buildPayload(state: CaseState): HumanReviewPayload {
  return {
    recommendation: state.recommendation,
    expected_value: state.expected_value,
    ev_breakdown: state.ev_breakdown,
    rationale: state.rationale,
    risks: state.risks ?? [],
    sol_status: state.sol_status,
    sol_deadline: state.sol_deadline,
    sol_days_remaining: state.sol_days_remaining,
    conflict_hit: state.conflict_hit,
    conflict_match: state.conflict_match,
    terminal_reason: state.terminal_reason,
    comparables_n: state.comparables.length,
  };
}

function buildResponse(
  threadId: string,
  state: CaseState
): IntakeStartResponse {
  return {
    thread_id: threadId,
    status: "needs_review",
    payload: buildPayload(state),
    state,
  };
}

function zeroEvBreakdown(contingencyRate = 0.33): EVBreakdown {
  return {
    expected_value: 0,
    p_win: 0,
    e_recovery: 0,
    e_cost_to_service: 0,
    contingency_rate: contingencyRate,
    n_comparables: 0,
    n_wins: 0,
  };
}

function applyCaseEconomics(
  state: CaseState,
  extracted: Partial<ExtractedFacts> & { has_prior_counsel?: boolean },
  scenarioId: ScenarioId
): CaseState {
  if (scenarioId !== "clean") {
    return state;
  }

  if (extracted.has_prior_counsel) {
    return {
      ...state,
      expected_value: 0,
      ev_breakdown: zeroEvBreakdown(state.contingency_rate ?? 0.33),
      recommendation: "pass",
    };
  }

  const comparables = generateComparables(
    {
      practice_area: state.practice_area,
      claim_type: state.claim_type,
      jurisdiction: state.jurisdiction,
      forum: state.forum,
      claimed_amount: state.claimed_amount,
      liability_strength: state.liability_strength,
      fact_summary: state.fact_summary,
    },
    scenarioId
  );
  const evBreakdown = computeEv(comparables);

  return {
    ...state,
    comparables,
    expected_value: evBreakdown.expected_value,
    ev_breakdown: evBreakdown,
    contingency_rate: evBreakdown.contingency_rate,
    recommendation: baseRecommendation(evBreakdown.expected_value, state.sol_status),
    predicted_cohort:
      state.claim_type && state.jurisdiction
        ? `${state.claim_type}::${state.jurisdiction}`
        : state.predicted_cohort,
  };
}

export function buildCleanScenario(transcript: string): IntakeStartResponse {
  const baseState: CaseState = {
    transcript,
    parties: ["Daniel Whitfield"],
    adverse_parties: ["Brightline Freight Co."],
    practice_area: "personal_injury",
    claim_type: "motor_vehicle",
    jurisdiction: "California",
    forum: "San Francisco Superior Court",
    incident_date: "2026-02-10",
    discovery_date: null,
    claimed_amount: 250000,
    liability_strength: "strong",
    fact_summary:
      "Rear-end collision at red light with admitted driver distraction documented in police report. Significant injuries including herniated disc and fractured wrist with surgery and ongoing treatment.",
    conflict_hit: false,
    conflict_match: null,
    conflict_status: "cleared",
    sol_status: "clear",
    sol_deadline: "2028-02-10",
    sol_days_remaining: 145,
    accrual_rule: "incident_date",
    accrual_date: "2026-02-10",
    comparables: [],
    expected_value: null,
    ev_breakdown: null,
    recommendation: null,
    rationale:
      "Strong liability with documented admission of distraction, corroborating witnesses, and substantial medical specials. Comparable cohort shows high win rate and recovery consistent with claimed damages. Expected net to firm exceeds screening threshold.",
    risks: [
      "Insurer may dispute extent of future medical treatment.",
      "Lost wages documentation may require employer verification.",
    ],
    predicted_cohort: null,
    fee_model: "contingency",
    contingency_rate: 0.33,
    human_decision: null,
    human_override: false,
    reviewer: null,
    reviewer_notes: null,
    terminal_reason: null,
    matter_ref: null,
  };
  const state = applyCaseEconomics(baseState, {}, "clean");
  return buildResponse("mock-clean-001", state);
}

export function buildConflictScenario(transcript: string): IntakeStartResponse {
  const state: CaseState = {
    transcript,
    parties: ["Patricia Nguyen"],
    adverse_parties: ["Meridian Health Systems"],
    practice_area: "medical_malpractice",
    claim_type: "surgical_error",
    jurisdiction: "New York",
    forum: "New York Supreme Court",
    incident_date: "2025-06-03",
    discovery_date: null,
    claimed_amount: 750000,
    liability_strength: "strong",
    fact_summary:
      "Routine gallbladder surgery at Meridian Health Systems resulted in bowel perforation, sepsis, and extended ICU stay. Independent physician review supports malpractice theory.",
    conflict_hit: true,
    conflict_match: "Meridian Health Systems",
    conflict_status: "blocked",
    sol_status: "clear",
    sol_deadline: "2027-06-03",
    sol_days_remaining: 402,
    accrual_rule: "incident_date",
    accrual_date: "2025-06-03",
    comparables: conflictComparables,
    expected_value: 0,
    ev_breakdown: conflictEvBreakdown,
    recommendation: "pass",
    rationale:
      "Hard conflict of interest detected. Meridian Health Systems is an existing firm client. Case cannot be pursued regardless of merits.",
    risks: [
      "Ethical wall prevents representation.",
      "Referral to conflict counsel may be appropriate.",
    ],
    predicted_cohort: null,
    fee_model: "contingency",
    contingency_rate: 0.33,
    human_decision: null,
    human_override: false,
    reviewer: null,
    reviewer_notes: null,
    terminal_reason: "hard_conflict",
    matter_ref: null,
  };
  return buildResponse("mock-conflict-001", state);
}

export function buildExpiredScenario(transcript: string): IntakeStartResponse {
  const state: CaseState = {
    transcript,
    parties: ["Marcus Bell"],
    adverse_parties: ["Greenfield Market"],
    practice_area: "premises_liability",
    claim_type: "slip_and_fall",
    jurisdiction: "California",
    forum: "Los Angeles Superior Court",
    incident_date: "2023-01-05",
    discovery_date: null,
    claimed_amount: 85000,
    liability_strength: "moderate",
    fact_summary:
      "Slip and fall on wet floor at Greenfield Market in Los Angeles without warning signage. Rotator cuff tear requiring surgical repair.",
    conflict_hit: false,
    conflict_match: null,
    conflict_status: "cleared",
    sol_status: "expired",
    sol_deadline: "2025-01-05",
    sol_days_remaining: -503,
    accrual_rule: "incident_date",
    accrual_date: "2023-01-05",
    comparables: expiredComparables,
    expected_value: 0,
    ev_breakdown: expiredEvBreakdown,
    recommendation: "pass",
    rationale:
      "Statute of limitations has expired. California two-year SOL for premises liability accrued on incident date. Filing is time-barred.",
    risks: [
      "No viable tolling argument identified from transcript.",
      "Potential client may need statute-of-limitations consultation elsewhere.",
    ],
    predicted_cohort: null,
    fee_model: "contingency",
    contingency_rate: 0.33,
    human_decision: null,
    human_override: false,
    reviewer: null,
    reviewer_notes: null,
    terminal_reason: "sol_expired",
    matter_ref: null,
  };
  return buildResponse("mock-expired-001", state);
}

export function detectScenario(transcript: string): ScenarioId {
  const normalized = transcript.toLowerCase();
  if (normalized.includes("meridian health")) {
    return "conflict";
  }
  if (
    normalized.includes("greenfield market") ||
    normalized.includes("january 5th, 2023") ||
    normalized.includes("january 5, 2023")
  ) {
    return "expired";
  }
  return "clean";
}

export function buildScenario(
  scenarioId: ScenarioId,
  transcript: string
): IntakeStartResponse {
  switch (scenarioId) {
    case "conflict":
      return buildConflictScenario(transcript);
    case "expired":
      return buildExpiredScenario(transcript);
    case "clean":
    default:
      return buildCleanScenario(transcript);
  }
}

export function buildScenarioFromTranscript(
  transcript: string
): IntakeStartResponse {
  const scenarioId = detectScenario(transcript);
  const extracted = extractFactsFromTranscript(transcript);
  const response = buildScenario(scenarioId, transcript);
  return applyExtractedFacts(response, extracted, scenarioId);
}

function applyExtractedFacts(
  response: IntakeStartResponse,
  extracted: Partial<ExtractedFacts> & { has_prior_counsel?: boolean },
  scenarioId: ScenarioId
): IntakeStartResponse {
  let state = { ...response.state };
  const factFields: (keyof ExtractedFacts)[] = [
    "parties",
    "adverse_parties",
    "practice_area",
    "claim_type",
    "jurisdiction",
    "forum",
    "incident_date",
    "discovery_date",
    "claimed_amount",
    "liability_strength",
    "fact_summary",
  ];

  for (const field of factFields) {
    const value = extracted[field];
    if (value !== null && value !== undefined) {
      (state as Record<string, unknown>)[field] = value;
    }
  }

  state = applyCaseEconomics(state, extracted, scenarioId);

  if (extracted.has_prior_counsel && scenarioId === "clean") {
    state.recommendation = "pass";
    state.rationale =
      "Caller reports existing representation or prior firm review on this matter. Intake should defer until conflict and engagement status are confirmed.";
    state.risks = [
      ...(state.risks ?? []),
      "Potential prior counsel or firm review requires verification before engagement.",
    ];
  } else if (scenarioId === "clean" && extracted.fact_summary) {
    const partyLabel = extracted.parties?.[0] ?? "the caller";
    const adverseLabel = extracted.adverse_parties?.[0] ?? "the adverse party";
    state.rationale = `Based on the intake transcript: ${partyLabel} describes ${extracted.fact_summary.slice(0, 220)}${extracted.fact_summary.length > 220 ? "…" : ""} Liability appears ${extracted.liability_strength ?? "moderate"} against ${adverseLabel}. Comparable cohort and EV math reflect the described claim profile.`;
  }

  return buildResponse(response.thread_id, state);
}
