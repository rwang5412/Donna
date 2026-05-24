"""FastAPI app: three endpoints map onto the existing pipeline.

  POST /intake                          → start_intake(transcript)
  POST /intake/{thread_id}/decision     → resume_with_decision(...)
  GET  /reconcile                       → trainer.reconcile()

State note: the pipeline uses an in-process MemorySaver, so a paused intake
only resumes within the same uvicorn process. Restart the server and the
thread is gone. Fine for the hackathon demo; swap to SqliteSaver in
agent/graph.py for cross-process durability.
"""
from __future__ import annotations

import os
from typing import Literal, Optional

from dotenv import load_dotenv
load_dotenv()

from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

_STATIC_DIR = Path(__file__).resolve().parent / "static"

from agent.chat import ChatMessage, step as chat_step
from agent.pipeline import resume_with_decision, resume_with_followup, start_intake
from agent.trainer import reconcile

app = FastAPI(
    title="Donna Intake Triage API",
    description="HTTP wrapper around the LangGraph intake-triage agent.",
    version="0.1.0",
)

# Permissive CORS for hackathon dev. Lock down `allow_origins` for production.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Request / response models ───────────────────────────────────────────────

class IntakeRequest(BaseModel):
    transcript: str = Field(
        ..., min_length=10,
        description="Raw call transcript (the screener+caller turns as a single string).",
    )


class DecisionRequest(BaseModel):
    human_decision: Literal["take", "pass"]
    reviewer: Optional[str] = None
    notes: Optional[str] = None


class FollowupRequest(BaseModel):
    answers: list[str] = Field(
        ...,
        description="Caller answers aligned by index with the questions in the followup interrupt payload.",
    )


class IntakeResponse(BaseModel):
    thread_id: str
    status: Literal["needs_followup", "needs_review", "completed"]
    payload: Optional[dict] = Field(
        default=None,
        description="When status='needs_followup' the payload carries clarifying questions; when status='needs_review' it carries the recommendation the reviewer must approve or override.",
    )


class DecisionResponse(BaseModel):
    thread_id: str
    matter_ref: Optional[str]
    human_decision: Optional[str]
    human_override: Optional[bool]
    state: dict


class ChatRequest(BaseModel):
    history: list[ChatMessage] = Field(
        default_factory=list,
        description="Full conversation so far. Empty list on the first turn (bot will greet).",
    )


class ChatResponse(BaseModel):
    assistant_message: str
    accumulated_transcript: str
    ready_to_screen: bool
    missing_fields: list[str]


# ── Endpoints ───────────────────────────────────────────────────────────────


@app.get("/healthz", tags=["meta"])
def healthz() -> dict:
    return {"ok": True, "service": "donna-intake"}


@app.get("/", include_in_schema=False)
def root() -> FileResponse:
    """Single-page Donna UI. Views are hash-routed (#intake, #dashboard)."""
    return FileResponse(_STATIC_DIR / "app.html")


# Any extra assets (images, etc.) you drop under server/static/ are served here.
if _STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=_STATIC_DIR), name="static")


@app.post("/intake", response_model=IntakeResponse, tags=["intake"])
def intake(req: IntakeRequest) -> IntakeResponse:
    """Run a transcript through the pipeline. Returns when the graph pauses
    at human_review (or completes if it halted at a gate)."""
    try:
        res = start_intake(req.transcript)
    except Exception as e:  # noqa: BLE001
        # Surface SOLDataMissing / EmptyMatterIndex / API auth errors with their
        # message intact — these are the loud-refusal cases the design wants visible.
        raise HTTPException(status_code=422, detail=f"{type(e).__name__}: {e}")
    return IntakeResponse(**{
        "thread_id": res["thread_id"],
        "status": res["status"],
        "payload": res.get("payload"),
    })


@app.post("/intake/{thread_id}/followup", response_model=IntakeResponse, tags=["intake"])
def submit_followup(thread_id: str, req: FollowupRequest) -> IntakeResponse:
    """Resume a graph paused at the followup node. The next response may be
    another followup (more questions), a needs_review pause, or completed."""
    try:
        res = resume_with_followup(thread_id, req.answers)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=422, detail=f"{type(e).__name__}: {e}")
    return IntakeResponse(
        thread_id=res["thread_id"],
        status=res["status"],
        payload=res.get("payload"),
    )


@app.post("/intake/{thread_id}/decision", response_model=DecisionResponse, tags=["intake"])
def submit_decision(thread_id: str, req: DecisionRequest) -> DecisionResponse:
    """Reviewer's accept/override on a paused intake. Resumes the graph to END."""
    try:
        res = resume_with_decision(
            thread_id, req.human_decision, reviewer=req.reviewer, notes=req.notes
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=422, detail=f"{type(e).__name__}: {e}")
    state = res["state"]
    return DecisionResponse(
        thread_id=res["thread_id"],
        matter_ref=state.get("matter_ref"),
        human_decision=state.get("human_decision"),
        human_override=state.get("human_override"),
        state=state,
    )


@app.get("/reconcile", tags=["trainer"])
def reconcile_report() -> dict:
    """Predicted-vs-realized cohort report from data/matter_store.json."""
    return reconcile()


@app.post("/chat", response_model=ChatResponse, tags=["intake"])
def chat(req: ChatRequest) -> ChatResponse:
    """One turn of the guided-intake chatbot. Stateless: pass the full
    history each time. When `ready_to_screen=true`, the frontend should
    POST `accumulated_transcript` to `/intake` to start the live pipeline.
    """
    try:
        out = chat_step(req.history)
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=422, detail=f"{type(e).__name__}: {e}")
    return ChatResponse(
        assistant_message=out.assistant_message,
        accumulated_transcript=out.accumulated_transcript,
        ready_to_screen=out.ready_to_screen,
        missing_fields=out.missing_fields,
    )
