"""High-level pipeline API.

Entry points wrap the LangGraph compiled graph:
  - start_intake(transcript, thread_id)        → runs to the first pause
  - resume_with_followup(thread_id, answers)   → resumes a followup interrupt
  - resume_with_decision(thread_id, decision)  → resumes a human_review interrupt

The graph can now pause at TWO different interrupts — `followup` (extraction
loop wants more facts) and `human_review` (attorney must accept/override).
They're distinguished by the `kind` field on the interrupt payload.

The graph uses an in-process MemorySaver, so all calls for a thread must
share the same process. Swap to SqliteSaver in graph.py to cross processes.
"""
from __future__ import annotations

import uuid
from typing import Optional

from langgraph.types import Command

from agent.graph import build_graph
from agent.state import CaseState

_graph_singleton = None


def _graph():
    global _graph_singleton
    if _graph_singleton is None:
        _graph_singleton = build_graph()
    return _graph_singleton


def _config(thread_id: str) -> dict:
    return {"configurable": {"thread_id": thread_id}}


def _interpret_result(graph, thread_id: str, result) -> dict:
    """Map a graph.invoke return value to {thread_id, status, payload, state}.

    status is one of:
      needs_followup — paused at the followup node; resume with answers
      needs_review   — paused at human_review; resume with decision
      completed      — graph reached END
    """
    interrupts = result.get("__interrupt__") if isinstance(result, dict) else None
    if interrupts:
        payload = interrupts[0].value if hasattr(interrupts[0], "value") else interrupts[0]
        kind = (payload or {}).get("kind") if isinstance(payload, dict) else None
        status = "needs_followup" if kind == "followup" else "needs_review"
        return {
            "thread_id": thread_id,
            "status": status,
            "payload": payload,
            "state": _snapshot(graph, thread_id),
        }
    return {
        "thread_id": thread_id,
        "status": "completed",
        "payload": None,
        "state": _snapshot(graph, thread_id),
    }


def start_intake(transcript: str, thread_id: Optional[str] = None) -> dict:
    """Run the graph until it pauses (followup or human_review) or completes."""
    thread_id = thread_id or str(uuid.uuid4())
    graph = _graph()
    initial = CaseState(transcript=transcript)
    result = graph.invoke(initial, config=_config(thread_id))
    return _interpret_result(graph, thread_id, result)


def resume_with_followup(thread_id: str, answers: list[str]) -> dict:
    """Resume a graph paused at the followup node with caller-provided
    answers. Returns the next interpretation — typically another followup
    pause, a human_review pause, or completion."""
    if not isinstance(answers, list) or not all(isinstance(a, str) for a in answers):
        raise ValueError("answers must be a list[str] aligned with the questions in the interrupt payload.")
    graph = _graph()
    result = graph.invoke(
        Command(resume={"answers": answers}),
        config=_config(thread_id),
    )
    return _interpret_result(graph, thread_id, result)


def resume_with_decision(thread_id: str, human_decision: str,
                         reviewer: Optional[str] = None,
                         notes: Optional[str] = None) -> dict:
    """Resume a paused intake with the reviewer's accept/override decision."""
    if human_decision not in ("take", "pass"):
        raise ValueError(f"human_decision must be 'take' or 'pass', got {human_decision!r}")
    graph = _graph()
    result = graph.invoke(
        Command(resume={
            "human_decision": human_decision,
            "reviewer": reviewer,
            "notes": notes,
        }),
        config=_config(thread_id),
    )
    out = _interpret_result(graph, thread_id, result)
    out["result"] = result
    return out


def _snapshot(graph, thread_id: str) -> dict:
    """Final/current state as a plain dict — easier to serialize for the CLI."""
    snap = graph.get_state(_config(thread_id))
    values = snap.values if hasattr(snap, "values") else snap
    if hasattr(values, "model_dump"):
        return values.model_dump(mode="json")
    if isinstance(values, dict):
        out = {}
        for k, v in values.items():
            if hasattr(v, "model_dump"):
                out[k] = v.model_dump(mode="json")
            elif isinstance(v, list):
                out[k] = [
                    x.model_dump(mode="json") if hasattr(x, "model_dump") else x
                    for x in v
                ]
            else:
                out[k] = v
        return out
    return {"raw": str(values)}
