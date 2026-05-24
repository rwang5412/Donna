"""LangGraph node functions.

Each node reads what it needs from CaseState and returns a partial dict
LangGraph merges back in. Halt nodes set `terminal_reason`; hard input
failures raise.
"""
from __future__ import annotations

import json
from datetime import datetime
from pathlib import Path
from typing import Literal, Optional

from langgraph.types import interrupt
from pydantic import BaseModel, Field

from agent import conflicts, deadlines, rag, valuation
from agent.llm import structured_call
from agent.prompts import (
    CLAIM_TYPES,
    EXTRACT_SYSTEM,
    EXTRACT_USER_TEMPLATE,
    FOLLOWUP_SYSTEM,
    FOLLOWUP_USER_TEMPLATE,
    RATIONALE_SYSTEM,
    RATIONALE_USER_TEMPLATE,
)
from agent.state import CaseState

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
MATTER_STORE_PATH = DATA_DIR / "matter_store.json"

MAX_FOLLOWUP_ROUNDS = 2
DISCOVERY_RULE_CLAIMS = {"misdiagnosis", "surgical_error", "pharmaceutical_injury"}


# ── Schemas the LLM nodes emit ────────────────────────────────────────────


class ExtractedFacts(BaseModel):
    parties: list[str] = Field(
        default_factory=list,
        description="Claimant-side parties (prospective client, family members claiming on their behalf).",
    )
    adverse_parties: list[str] = Field(
        default_factory=list,
        description="Named defendants or potentially adverse entities (hospitals, drivers, businesses, employers).",
    )
    practice_area: Optional[str] = Field(
        default=None,
        description="Coarse area: personal_injury, medical_malpractice, product_liability, employment, wrongful_death.",
    )
    claim_type: Optional[str] = Field(
        default=None,
        description="One of the locked claim_types in the system prompt.",
    )
    jurisdiction: Optional[str] = Field(
        default=None,
        description="US state where the incident occurred, full name e.g. 'California'.",
    )
    forum: Optional[str] = Field(
        default=None,
        description="Specific court / agency if the caller named one. Usually null.",
    )
    incident_date: Optional[str] = Field(
        default=None, description="ISO YYYY-MM-DD."
    )
    discovery_date: Optional[str] = Field(
        default=None,
        description="ISO YYYY-MM-DD on which harm was first discovered (typical for misdiagnosis / surgical_error / pharmaceutical_injury). Null if not distinct from incident_date.",
    )
    claimed_amount: Optional[float] = Field(
        default=None,
        description="Dollar figure stated by the caller for medical bills / lost wages / other damages.",
    )
    liability_strength: Optional[Literal["weak", "moderate", "strong"]] = Field(
        default=None,
        description="strong if liability admitted/documented; moderate if disputed; weak if unclear.",
    )
    fact_summary: str = Field(
        description="One-paragraph factual summary in your own words; no legal conclusions.",
    )


class FollowupQuestions(BaseModel):
    questions: list[str] = Field(
        description="1–3 short, specific questions grounded in what the caller already said. Empty only if you truly cannot phrase anything useful.",
    )


class RationaleAndRisks(BaseModel):
    rationale: str = Field(description="2-4 sentence rationale supporting the deterministic label.")
    risks: list[str] = Field(
        default_factory=list,
        description="1-3 specific risks the reviewer should weigh. Empty list if none worth surfacing.",
    )


# ── Nodes ─────────────────────────────────────────────────────────────────


def extract_facts(state: CaseState) -> dict:
    """One LLM call → structured facts."""
    facts = structured_call(
        system=EXTRACT_SYSTEM,
        user=EXTRACT_USER_TEMPLATE.format(transcript=state.transcript),
        schema_cls=ExtractedFacts,
    )
    return {
        "parties": facts.parties,
        "adverse_parties": facts.adverse_parties,
        "practice_area": facts.practice_area,
        "claim_type": facts.claim_type,
        "jurisdiction": facts.jurisdiction,
        "forum": facts.forum,
        "incident_date": facts.incident_date,
        "discovery_date": facts.discovery_date,
        "claimed_amount": facts.claimed_amount,
        "liability_strength": facts.liability_strength,
        "fact_summary": facts.fact_summary,
    }


def critical_gaps(state: CaseState) -> list[str]:
    """Fields whose absence will either halt screening (SOL math) or
    materially weaken it (conflicts check, EV cohort match). Routing
    decision; not an LLM judgement."""
    gaps: list[str] = []
    if not state.claim_type:
        gaps.append("claim_type")
    if not state.jurisdiction:
        gaps.append("jurisdiction")
    if not state.incident_date:
        gaps.append("incident_date")
    if state.claim_type in DISCOVERY_RULE_CLAIMS and not state.discovery_date:
        gaps.append("discovery_date")
    if not state.adverse_parties:
        gaps.append("adverse_parties")
    return gaps


def followup(state: CaseState) -> dict:
    """Ask the caller targeted clarifying questions, then loop back to
    extract_facts with the augmented transcript. Pauses via interrupt();
    resume payload must be {'answers': [...]} aligned by index with the
    questions in the interrupt payload."""
    gaps = critical_gaps(state)
    questions = structured_call(
        system=FOLLOWUP_SYSTEM,
        user=FOLLOWUP_USER_TEMPLATE.format(
            transcript=state.transcript,
            fact_summary=state.fact_summary or "(no summary yet)",
            claim_type=state.claim_type or "—",
            jurisdiction=state.jurisdiction or "—",
            incident_date=state.incident_date or "—",
            discovery_date=state.discovery_date or "—",
            parties=", ".join(state.parties or []) or "—",
            adverse_parties=", ".join(state.adverse_parties or []) or "—",
            critical_gaps=", ".join(gaps) or "none",
            round=state.followup_round + 1,
            max_rounds=MAX_FOLLOWUP_ROUNDS,
        ),
        schema_cls=FollowupQuestions,
        max_tokens=400,
    )
    if not questions.questions:
        # Nothing to ask → bail out of the loop and let routing send us on.
        return {"followup_round": state.followup_round + 1, "followup_questions": []}

    payload = {
        "kind": "followup",
        "round": state.followup_round + 1,
        "max_rounds": MAX_FOLLOWUP_ROUNDS,
        "questions": questions.questions,
        "critical_gaps": gaps,
    }
    decision = interrupt(payload)
    if not isinstance(decision, dict) or "answers" not in decision:
        raise ValueError(
            "followup must be resumed with {'answers': [str, ...]} aligned with the questions."
        )
    answers = decision["answers"] or []

    qa_lines = []
    for i, q in enumerate(questions.questions):
        a = answers[i] if i < len(answers) else ""
        qa_lines.append(f"Screener (followup): {q}")
        qa_lines.append(f"Caller: {a.strip() if a else '(no answer)'}")
    augmented = (
        state.transcript
        + f"\n\n--- Followup round {state.followup_round + 1} ---\n"
        + "\n".join(qa_lines)
    )
    return {
        "transcript": augmented,
        "followup_round": state.followup_round + 1,
        "followup_questions": questions.questions,
    }


def conflicts_check(state: CaseState) -> dict:
    match = conflicts.check(state.parties or [], state.adverse_parties or [])
    if match:
        return {
            "conflict_hit": True,
            "conflict_status": "blocked",
            "conflict_match": (
                f"{match['incoming']} matches firm-indexed {match['firm_party']} "
                f"({match['relationship']}; {match['matched_on']})"
            ),
            "terminal_reason": "conflict",
        }
    return {"conflict_hit": False, "conflict_status": "cleared"}


def sol_check(state: CaseState) -> dict:
    """Deterministic SOL math. Missing/unmapped inputs raise SOLDataMissing."""
    info = deadlines.compute_status(
        incident_date=state.incident_date,
        claim_type=state.claim_type,
        jurisdiction=state.jurisdiction,
        discovery_date=state.discovery_date,
    )
    out = {
        "sol_status": info["status"],
        "sol_deadline": info["deadline"],
        "sol_days_remaining": info["days_remaining"],
        "accrual_rule": info["accrual_rule"],
        "accrual_date": info["accrual_date"],
    }
    if info["status"] == "expired":
        out["terminal_reason"] = "sol_expired"
    return out


def retrieve_comparables(state: CaseState) -> dict:
    """Cohort-filtered k-NN: prefer (claim_type, jurisdiction)-matched neighbors,
    widen on the fly if the cohort is too thin. Empty store → throws."""
    if not state.fact_summary:
        raise ValueError("retrieve_comparables called without fact_summary.")
    if state.claim_type and state.jurisdiction:
        comps = rag.retrieve_cohort(
            state.claim_type, state.jurisdiction, state.fact_summary, k=8
        )
    else:
        comps = rag.retrieve(state.fact_summary, k=8)
    return {"comparables": comps}


def score_recommendation(state: CaseState) -> dict:
    """Deterministic EV + LLM-written rationale."""
    if not state.comparables:
        raise ValueError("score_recommendation called with no comparables.")

    ev = valuation.compute(state.comparables)
    sol_status = state.sol_status or "clear"
    label = valuation.base_recommendation(ev["expected_value"], sol_status)

    comp_lines = []
    for c in state.comparables[:5]:
        verdict = "won" if c.won else "lost"
        comp_lines.append(
            f"  - [{c.matter_id}] {c.claim_type} / {c.jurisdiction} | "
            f"{verdict} recovery=${c.outcome_amount:,.0f} cost=${c.cost_to_service:,.0f} "
            f"cont={c.contingency_rate:.0%} sim={c.similarity:.2f}"
        )
    comparables_block = "\n".join(comp_lines) if comp_lines else "  (none)"

    user = RATIONALE_USER_TEMPLATE.format(
        parties=", ".join(state.parties or []) or "—",
        adverse_parties=", ".join(state.adverse_parties or []) or "—",
        claim_type=state.claim_type or "—",
        practice_area=state.practice_area or "—",
        jurisdiction=state.jurisdiction or "—",
        forum=state.forum or "—",
        incident_date=state.incident_date or "—",
        discovery_date=state.discovery_date or "—",
        claimed_amount=f"${state.claimed_amount:,.0f}" if state.claimed_amount else "not stated",
        liability_strength=state.liability_strength or "—",
        fact_summary=state.fact_summary or "—",
        sol_status=sol_status,
        sol_deadline=state.sol_deadline or "—",
        sol_days_remaining=state.sol_days_remaining
            if state.sol_days_remaining is not None else "—",
        accrual_rule=state.accrual_rule or "—",
        accrual_date=state.accrual_date or "—",
        base_label=label,
        expected_value=ev["expected_value"],
        p_win=ev["p_win"],
        e_recovery=ev["e_recovery"],
        e_cost=ev["e_cost_to_service"],
        contingency_rate=ev["contingency_rate"],
        n_comparables=ev["n_comparables"],
        n_wins=ev["n_wins"],
        comparables_block=comparables_block,
    )

    detail = structured_call(
        system=RATIONALE_SYSTEM,
        user=user,
        schema_cls=RationaleAndRisks,
        max_tokens=900,
    )

    cohort = f"{state.claim_type}::{state.jurisdiction}"
    return {
        "expected_value": ev["expected_value"],
        "ev_breakdown": ev,
        "recommendation": label,
        "rationale": detail.rationale,
        "risks": detail.risks,
        "predicted_cohort": cohort,
        "fee_model": "contingency",
        "contingency_rate": ev["contingency_rate"],
    }


def halt_summary(state: CaseState) -> dict:
    """Short-circuit summary when a gate halts the graph. No LLM call."""
    reason = state.terminal_reason
    if reason == "conflict":
        return {
            "recommendation": "pass",
            "rationale": (
                f"Hard conflict detected: {state.conflict_match}. "
                "Firm cannot ethically take this matter."
            ),
            "risks": ["Conflict of interest — refer out."],
        }
    if reason == "sol_expired":
        return {
            "recommendation": "pass",
            "rationale": (
                f"Statute of limitations expired on {state.sol_deadline} "
                f"({-(state.sol_days_remaining or 0)} days ago). "
                "Matter is time-barred."
            ),
            "risks": ["Time-barred — verify with attorney before sending refusal."],
        }
    return {
        "recommendation": "pass",
        "rationale": f"Halted: {reason or 'unknown reason'}.",
        "risks": [],
    }


def human_review(state: CaseState) -> dict:
    """Pause the graph for human approval/override."""
    payload = {
        "kind": "human_review",
        "recommendation": state.recommendation,
        "expected_value": state.expected_value,
        "ev_breakdown": state.ev_breakdown,
        "rationale": state.rationale,
        "risks": state.risks or [],
        "sol_status": state.sol_status,
        "sol_deadline": state.sol_deadline,
        "sol_days_remaining": state.sol_days_remaining,
        "conflict_hit": state.conflict_hit,
        "conflict_match": state.conflict_match,
        "terminal_reason": state.terminal_reason,
        "comparables_n": len(state.comparables),
    }
    decision = interrupt(payload)
    if not isinstance(decision, dict) or decision.get("human_decision") not in ("take", "pass"):
        raise ValueError(
            "human_review must be resumed with {'human_decision': 'take'|'pass', ...}"
        )
    override = decision["human_decision"] != state.recommendation
    return {
        "human_decision": decision["human_decision"],
        "human_override": override,
        "reviewer": decision.get("reviewer"),
        "reviewer_notes": decision.get("notes"),
    }


# ── matter_store persistence ────────────────────────────────────────────────

_CASE_STATE_FIELDS = (
    "parties", "adverse_parties", "practice_area", "claim_type", "jurisdiction",
    "forum", "incident_date", "discovery_date", "accrual_rule", "accrual_date",
    "sol_deadline", "sol_status", "conflict_status", "claimed_amount",
    "liability_strength", "fee_model", "contingency_rate",
)


def _case_state_subset(state: CaseState, matter_id: str) -> dict:
    out = {"matter_id": matter_id}
    dump = state.model_dump(mode="json")
    for f in _CASE_STATE_FIELDS:
        if f in dump and dump[f] is not None:
            out[f] = dump[f]
    return out


def persist(state: CaseState) -> dict:
    """Append a matter_store row.

    matter_store.json is the single source of truth (design principle §7.6).
    This rewrites the whole file rather than tail-appending because the
    seed file is a JSON list, not JSONL — keeping one format avoids the
    fork the trainer would otherwise need to merge.
    """
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if MATTER_STORE_PATH.exists():
        store = json.loads(MATTER_STORE_PATH.read_text())
        if not isinstance(store, list):
            raise RuntimeError(
                f"{MATTER_STORE_PATH} is not a JSON list — refusing to overwrite."
            )
    else:
        store = []

    now = datetime.utcnow().isoformat(timespec="seconds") + "Z"
    matter_id = state.matter_ref or _next_matter_id(store)

    row = {
        "matter_id": matter_id,
        "created_at": now,
        "closed_at": None,
        "case_state": _case_state_subset(state, matter_id),
        "predicted_ev": state.expected_value,
        "predicted_recommendation": state.recommendation,
        "predicted_cohort": state.predicted_cohort,
        "human_decision": state.human_decision,
        "human_override": state.human_override,
        "terminal_reason": state.terminal_reason,
        "realized_outcome_amount": None,
        "realized_cost_to_service": None,
        "realized_fee_recovery": None,
        "won": None,
    }
    store.append(row)
    MATTER_STORE_PATH.write_text(json.dumps(store, indent=2))
    return {"matter_ref": matter_id}


def _next_matter_id(store: list[dict]) -> str:
    max_n = 0
    for r in store:
        mid = r.get("matter_id", "")
        if isinstance(mid, str) and mid.startswith("M-"):
            try:
                max_n = max(max_n, int(mid.split("-")[1]))
            except ValueError:
                continue
    return f"M-{max_n + 1:05d}"
