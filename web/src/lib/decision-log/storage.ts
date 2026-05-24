import type { CaseState, IntakeStartResponse } from "@/types/intake";
import type { DecisionLogEntry, DecisionOutcome } from "@/types/decision-log";
import { DECISION_LOG_STORAGE_KEY } from "@/types/decision-log";

function readRaw(): DecisionLogEntry[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(DECISION_LOG_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as DecisionLogEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRaw(entries: DecisionLogEntry[]): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(
    DECISION_LOG_STORAGE_KEY,
    JSON.stringify(entries)
  );
}

export function getDecisionLog(): DecisionLogEntry[] {
  return readRaw().sort(
    (a, b) =>
      new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
  );
}

export function appendDecisionLogEntry(entry: DecisionLogEntry): DecisionLogEntry[] {
  const entries = readRaw();
  entries.unshift(entry);
  writeRaw(entries);
  return getDecisionLog();
}

export function buildDecisionLogEntry(
  response: IntakeStartResponse,
  outcome: DecisionOutcome,
  overrides?: Partial<DecisionLogEntry>
): DecisionLogEntry {
  const state: CaseState = response.state;
  const humanOverride =
    outcome !== "flagged" &&
    state.recommendation !== null &&
    outcome !== state.recommendation;

  return {
    id: crypto.randomUUID(),
    thread_id: response.thread_id,
    recorded_at: new Date().toISOString(),
    matter_ref: state.matter_ref,
    parties: state.parties,
    adverse_parties: state.adverse_parties,
    claim_type: state.claim_type,
    jurisdiction: state.jurisdiction,
    predicted_recommendation: state.recommendation,
    predicted_ev: state.expected_value,
    human_decision: outcome,
    human_override: outcome === "flagged" ? false : humanOverride,
    reviewer: state.reviewer,
    reviewer_notes: state.reviewer_notes,
    terminal_reason: state.terminal_reason,
    ...overrides,
  };
}

export function recordDecisionFromState(
  response: IntakeStartResponse,
  outcome: DecisionOutcome,
  patch?: Partial<DecisionLogEntry>
): DecisionLogEntry[] {
  const entry = buildDecisionLogEntry(response, outcome, patch);
  return appendDecisionLogEntry(entry);
}
