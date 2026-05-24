"""High-level pipeline API.

Two entry points wrap the LangGraph compiled graph:
  - start_intake(transcript, thread_id)         → runs to human_review pause
  - resume_with_decision(thread_id, decision)   → resumes through persist/END

The graph uses an in-process MemorySaver, so both calls must share the same
process. Swap MemorySaver for SqliteSaver in graph.py to cross processes.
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


def start_intake(transcript: str, thread_id: Optional[str] = None) -> dict:
    """Run the graph until it pauses at human_review (or completes early
    on a halt). Returns {thread_id, status, payload, state}.

      status="needs_review"  — graph paused at human_review, call resume_with_decision
      status="completed"     — graph reached END (only happens if you also
                                pre-supply a decision, which start_intake doesn't)
    """
    thread_id = thread_id or str(uuid.uuid4())
    graph = _graph()
    initial = CaseState(transcript=transcript)

    result = graph.invoke(initial, config=_config(thread_id))
    # LangGraph returns the current state at the interrupt boundary; the
    # interrupt payload is on `result["__interrupt__"]` when paused.
    interrupts = result.get("__interrupt__") if isinstance(result, dict) else None
    if interrupts:
        payload = interrupts[0].value if hasattr(interrupts[0], "value") else interrupts[0]
        return {
            "thread_id": thread_id,
            "status": "needs_review",
            "payload": payload,
            "state": _snapshot(graph, thread_id),
        }
    return {
        "thread_id": thread_id,
        "status": "completed",
        "payload": None,
        "state": _snapshot(graph, thread_id),
    }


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
    return {
        "thread_id": thread_id,
        "status": "completed",
        "payload": None,
        "state": _snapshot(graph, thread_id),
        "result": result,
    }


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
