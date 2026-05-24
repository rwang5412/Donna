"""LangGraph wiring.

  extract_facts ─┬─ gaps & under cap → followup → (loop) extract_facts
                 └─ ready → conflicts_check ─┬─ hit ─────────→ halt_summary →┐
                                             └─ clear → sol_check ┬─ expired→┤
                                                                  │         ▼
                                                                  │   human_review → persist → END
                                                                  │         ▲
                                                                  └─ clear/borderline → retrieve_comparables
                                                                                           → score_recommendation → ┘
"""
from __future__ import annotations

from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import StateGraph, START, END

from agent.nodes import (
    MAX_FOLLOWUP_ROUNDS,
    conflicts_check,
    critical_gaps,
    extract_facts,
    followup,
    halt_summary,
    human_review,
    persist,
    retrieve_comparables,
    score_recommendation,
    sol_check,
)
from agent.state import CaseState


def _route_after_extract(state: CaseState) -> str:
    if state.followup_round >= MAX_FOLLOWUP_ROUNDS:
        return "conflicts"
    return "followup" if critical_gaps(state) else "conflicts"


def _route_after_conflicts(state: CaseState) -> str:
    return "halt" if state.conflict_hit else "sol"


def _route_after_sol(state: CaseState) -> str:
    return "halt" if state.sol_status == "expired" else "retrieve"


def build_graph(checkpointer=None):
    g = StateGraph(CaseState)

    g.add_node("extract_facts", extract_facts)
    g.add_node("followup", followup)
    g.add_node("conflicts_check", conflicts_check)
    g.add_node("sol_check", sol_check)
    g.add_node("retrieve_comparables", retrieve_comparables)
    g.add_node("score_recommendation", score_recommendation)
    g.add_node("halt_summary", halt_summary)
    g.add_node("human_review", human_review)
    g.add_node("persist", persist)

    g.add_edge(START, "extract_facts")
    g.add_conditional_edges(
        "extract_facts",
        _route_after_extract,
        {"followup": "followup", "conflicts": "conflicts_check"},
    )
    g.add_edge("followup", "extract_facts")

    g.add_conditional_edges(
        "conflicts_check",
        _route_after_conflicts,
        {"halt": "halt_summary", "sol": "sol_check"},
    )
    g.add_conditional_edges(
        "sol_check",
        _route_after_sol,
        {"halt": "halt_summary", "retrieve": "retrieve_comparables"},
    )

    g.add_edge("retrieve_comparables", "score_recommendation")
    g.add_edge("score_recommendation", "human_review")
    g.add_edge("halt_summary", "human_review")
    g.add_edge("human_review", "persist")
    g.add_edge("persist", END)

    return g.compile(checkpointer=checkpointer or MemorySaver())
