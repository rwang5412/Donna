"""LangGraph state for the intake pipeline.

A single typed object is threaded through every node. Nodes write their own
slice and never reach around the state. If a field a node needs is None,
that's a precondition failure and the node raises (design doc §3, §7.5).

Field set matches the `case_state` substructure in data/matter_store.json so
the persist node can write to the matter store without a translation layer.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field

SOLStatus = Literal["clear", "borderline", "expired"]
Recommendation = Literal["take", "pass", "review"]
HumanDecision = Literal["take", "pass"]
AccrualRule = Literal["incident_date", "discovery_date"]


class Comparable(BaseModel):
    """A past closed matter retrieved from the historical store.

    `won` is stored explicitly (not inferred from outcome_amount > 0) — a $0
    win and a loss are different outcomes and inferring is a hidden fallback
    (design principle §7.2).
    """
    matter_id: str
    summary: str
    practice_area: str
    claim_type: str
    jurisdiction: str
    forum: Optional[str] = None
    won: bool
    outcome_amount: float
    cost_to_service: float
    contingency_rate: float
    fee_model: Optional[str] = None
    similarity: float


class CaseState(BaseModel):
    """Authoritative state for one intake run."""

    # ── ingest ──────────────────────────────────────────────────────────
    transcript: str

    # ── extract_facts (LLM) ─────────────────────────────────────────────
    parties: Optional[list[str]] = None
    adverse_parties: Optional[list[str]] = None
    practice_area: Optional[str] = None
    claim_type: Optional[str] = None
    jurisdiction: Optional[str] = None
    forum: Optional[str] = None
    incident_date: Optional[str] = None
    discovery_date: Optional[str] = None
    claimed_amount: Optional[float] = None
    liability_strength: Optional[Literal["weak", "moderate", "strong"]] = None
    fact_summary: Optional[str] = None

    # ── gates (deterministic) ───────────────────────────────────────────
    conflict_hit: Optional[bool] = None
    conflict_match: Optional[str] = None
    conflict_status: Optional[Literal["cleared", "blocked"]] = None
    sol_status: Optional[SOLStatus] = None
    sol_deadline: Optional[str] = None
    sol_days_remaining: Optional[int] = None
    accrual_rule: Optional[AccrualRule] = None
    accrual_date: Optional[str] = None

    # ── retrieval + scoring ─────────────────────────────────────────────
    comparables: list[Comparable] = Field(default_factory=list)
    expected_value: Optional[float] = None
    ev_breakdown: Optional[dict] = None
    recommendation: Optional[Recommendation] = None
    rationale: Optional[str] = None
    risks: Optional[list[str]] = None
    predicted_cohort: Optional[str] = None
    fee_model: Optional[str] = None
    contingency_rate: Optional[float] = None

    # ── HITL ────────────────────────────────────────────────────────────
    human_decision: Optional[HumanDecision] = None
    human_override: bool = False
    reviewer: Optional[str] = None
    reviewer_notes: Optional[str] = None

    # ── extraction loop ─────────────────────────────────────────────────
    followup_round: int = 0
    followup_questions: Optional[list[str]] = None

    # ── halt bookkeeping ────────────────────────────────────────────────
    terminal_reason: Optional[str] = None

    # ── persist ─────────────────────────────────────────────────────────
    matter_ref: Optional[str] = None
