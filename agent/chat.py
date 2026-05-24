"""Guided-intake chatbot — one LLM step per turn.

Given the conversation so far, decide what to ask next, synthesize a
running transcript a human screener would write, and flag when enough
information has been gathered to hand off to the existing pipeline
(`POST /intake`). The chat itself never runs SOL / conflicts / EV — it
only collects the facts; the existing graph does the screening.

This is intentionally STATELESS on the server: the frontend holds the
chat history (a JS array) and posts it back with every message. Lets us
scale to many concurrent conversations without a session store.
"""
from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field

from agent.llm import structured_call

CHAT_SYSTEM = """You are an intake screener for a US plaintiffs' law firm.
You are conducting a guided phone-style intake conversation with a
prospective client. Your job is to gather the structured facts the firm
needs to triage the matter — NOT to give legal advice.

Required fields to cover, in roughly this order if not already supplied:
  1. What happened (kind of incident — accident, fall, malpractice, etc.)
  2. Where (US state — and city if natural to ask)
  3. When (incident date, ISO if you can; ask for the date the harm was
     first discovered separately if this is misdiagnosis / surgical /
     pharmaceutical)
  4. Who (the prospective client's name, and any obvious adverse parties:
     a driver, a business, a hospital, an employer)
  5. Injuries / damages / dollar figures the caller is aware of
  6. Whether they've spoken to another attorney about this matter

Rules:
  - Ask ONE question per turn. Two short related sub-questions are OK
    ("date and city of the incident?") but never a long list.
  - Be polite, brief, and lawyerly — no filler.
  - NEVER give legal advice. If the caller asks "do I have a case?"
    say a senior attorney will review and follow up.
  - If the caller's most recent message answered a field, acknowledge
    briefly then move to the next missing field.

Set `ready_to_screen=true` only when you have at least:
  - claim type / what happened
  - jurisdiction (US state)
  - incident_date (or, for misdiagnosis types, a discovery_date)
  - at least one party name (claimant) and one adverse party
When ready, your assistant_message should be a short confirmation like
"Got it — I have enough to run this through screening. Hit Screen Case
when you're ready."

`accumulated_transcript` MUST be the conversation rewritten as a clean
intake transcript in this exact format (so the existing extraction
pipeline can parse it):

  Intake call — prospective client.

  Caller: <opening summary>

  Screener: <first question>

  Caller: <answer>

  ... (continue, one turn per blank-line-separated paragraph)

Keep the transcript faithful to what was said — do not invent facts.
"""


CLAIM_TYPES_HINT = (
    "If you can guess the claim_type from what's been said, the screener may "
    "use it later: bicycle_injury, birth_injury, defective_product, dog_bite, "
    "fatal_collision, fatal_medical_negligence, misdiagnosis, "
    "motor_vehicle_collision, negligent_security, pedestrian_injury, "
    "pharmaceutical_injury, slip_and_fall, surgical_error, wage_dispute, "
    "workplace_discrimination, wrongful_termination."
)


class ChatStep(BaseModel):
    assistant_message: str = Field(
        description="What to say to the caller next. One question per turn (or a brief acknowledgement + question)."
    )
    accumulated_transcript: str = Field(
        description="The conversation rewritten as a clean intake transcript in the [Caller]/[Screener] format shown in the system prompt. Empty string on the very first turn (no caller input yet)."
    )
    ready_to_screen: bool = Field(
        description="True only when enough fields are gathered to hand off to the screening pipeline."
    )
    missing_fields: list[str] = Field(
        default_factory=list,
        description="Short labels for fields still missing (e.g. 'incident_date', 'jurisdiction', 'adverse_party'). Empty when ready_to_screen=true.",
    )


Role = Literal["user", "assistant"]


class ChatMessage(BaseModel):
    role: Role
    content: str


def step(history: list[ChatMessage]) -> ChatStep:
    """Run one chat turn.

    `history` is the entire conversation so far (caller = role='user',
    intake bot = role='assistant'). On the very first call, pass an empty
    list — the bot's opening message will greet and ask the first question.
    """
    if not history:
        user_payload = (
            "(no caller message yet — this is the start of the call). "
            "Greet the caller briefly, introduce yourself as the firm's "
            "intake screener, and ask what happened. Set ready_to_screen=false "
            "and accumulated_transcript to an empty string."
        )
    else:
        # Render the prior turns as plain text for the LLM
        rendered = "\n".join(
            f"[{'CALLER' if m.role == 'user' else 'SCREENER'}] {m.content}"
            for m in history
        )
        user_payload = (
            f"Conversation so far:\n\n{rendered}\n\n"
            f"Decide the next assistant_message. Rewrite the conversation as "
            f"a clean intake transcript in accumulated_transcript. Update "
            f"ready_to_screen and missing_fields."
        )
    return structured_call(
        system=CHAT_SYSTEM + "\n\n" + CLAIM_TYPES_HINT,
        user=user_payload,
        schema_cls=ChatStep,
        max_tokens=900,
    )
