"""Run the five test transcripts through the live pipeline and print:
  - extracted facts
  - SOL + conflict result
  - retrieved comparables (the RAG output)
  - EV breakdown + recommendation + rationale + risks
  - persisted matter_ref after a stub human decision
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

from dotenv import load_dotenv
load_dotenv()

# Pin "today" so SOL math is reproducible (matches the dates the transcripts were designed for)
os.environ.setdefault("INTAKE_TODAY", "2026-05-23")

from agent import nodes, graph as graph_module
from agent.state import CaseState

# Stub mode: bypass LLM calls (extract + rationale) so retrieval/gates/EV/persist
# run on the live Chroma store even when OPENAI_API_KEY is invalid. Set
# USE_STUBS=0 once auth works to exercise the live LLM path.
USE_STUBS = os.environ.get("USE_STUBS", "1") == "1"

ROOT = Path(__file__).resolve().parent.parent
TRANSCRIPTS = [
    "test1_motor_vehicle.txt",
    "test2_conflict_sentinel.txt",
    "test3_dogbite_expired.txt",
    "test4_pedestrian_borderline.txt",
    "test5_misdiagnosis_discovery.txt",
]


# One stub extraction per transcript: structured facts the LLM *should* pull
# from each. Lets us prove the rest of the pipeline end-to-end without the API.
STUB_FACTS = {
    "test1_motor_vehicle.txt": dict(
        parties=["Lena Park"], adverse_parties=["Coastline Parcel Express"],
        practice_area="personal_injury", claim_type="motor_vehicle_collision",
        jurisdiction="California", forum=None, incident_date="2026-03-24",
        discovery_date=None, claimed_amount=42_000.0, liability_strength="strong",
        fact_summary=(
            "Rear-/side-impact collision on I-880, Oakland CA; commercial delivery van "
            "drifted into lane, cited at scene; dashcam footage available; client treated "
            "for concussion and torn meniscus with surgery pending."
        ),
    ),
    "test2_conflict_sentinel.txt": dict(
        parties=["Andre Bellamy"],
        adverse_parties=["Sentinel Property Group", "Crestview Apartments"],
        practice_area="personal_injury", claim_type="negligent_security",
        jurisdiction="California", forum=None, incident_date="2025-11-24",
        discovery_date=None, claimed_amount=58_000.0, liability_strength="moderate",
        fact_summary=(
            "Assault in parking garage of Crestview Apartments (Long Beach, CA); broken "
            "cameras and out lighting at the incident location, with documented prior "
            "tenant complaints; client suffered broken jaw."
        ),
    ),
    "test3_dogbite_expired.txt": dict(
        parties=["Janice Holloway"], adverse_parties=["dog owner (neighbor, name unknown)"],
        practice_area="personal_injury", claim_type="dog_bite",
        jurisdiction="Texas", forum=None, incident_date="2023-12-05",
        discovery_date=None, claimed_amount=14_000.0, liability_strength="moderate",
        fact_summary=(
            "Neighbor's German shepherd, off-lead, bit client's forearm and thigh in "
            "Houston, TX; Animal Control report on file with prior complaints; residual "
            "nerve damage in two fingers."
        ),
    ),
    "test4_pedestrian_borderline.txt": dict(
        parties=["Theo Marchetti"],
        adverse_parties=["registered owner of silver SUV (hit-and-run driver)"],
        practice_area="personal_injury", claim_type="pedestrian_injury",
        jurisdiction="New York", forum=None, incident_date="2024-01-09",
        discovery_date=None, claimed_amount=180_000.0, liability_strength="moderate",
        fact_summary=(
            "Hit-and-run at Atlantic Avenue crosswalk, Brooklyn NY; bodega camera captured "
            "plate; registered owner identified, disputes driver identity; client suffered "
            "fractured pelvis and torn labrum with two surgeries."
        ),
    ),
    "test5_misdiagnosis_discovery.txt": dict(
        parties=["Priya Ramanathan"],
        adverse_parties=["Westridge Medical Group", "Dr. Aaronson"],
        practice_area="medical_malpractice", claim_type="misdiagnosis",
        jurisdiction="California", forum=None, incident_date="2022-09-14",
        discovery_date="2026-01-23", claimed_amount=None, liability_strength="moderate",
        fact_summary=(
            "Breast lump presented 2022-09-14 at Westridge Medical Group (San Diego, CA); "
            "ultrasound called benign cyst; subsequent biopsy 2026-01 confirmed stage III "
            "invasive ductal carcinoma; new oncologist stated on-record this should have "
            "been caught in 2022."
        ),
    ),
}


def _make_stub_extract(fname: str):
    def _stub(state: CaseState) -> dict:
        return STUB_FACTS[fname]
    return _stub


def _stub_score(state: CaseState) -> dict:
    """Bypass the rationale LLM. Compute EV deterministically and use a
    placeholder rationale string."""
    from agent import valuation
    ev = valuation.compute(state.comparables)
    label = valuation.base_recommendation(ev["expected_value"], state.sol_status or "clear")
    return dict(
        expected_value=ev["expected_value"], ev_breakdown=ev, recommendation=label,
        rationale="(stub — rationale LLM bypassed; enable with USE_STUBS=0 once OPENAI_API_KEY is valid)",
        risks=[],
        predicted_cohort=f"{state.claim_type}::{state.jurisdiction}",
        fee_model="contingency",
        contingency_rate=ev["contingency_rate"],
    )


def _patch_for_stubs(fname: str) -> None:
    nodes.extract_facts = _make_stub_extract(fname)
    nodes.score_recommendation = _stub_score
    graph_module.extract_facts = nodes.extract_facts
    graph_module.score_recommendation = nodes.score_recommendation
    # Force a fresh compiled graph that uses the patched callables
    import agent.pipeline as p
    p._graph_singleton = None


# Imported after the stub plumbing so we can rebuild the graph per-call
from agent.pipeline import resume_with_decision, start_intake  # noqa: E402


def _fmt(v, default="—"):
    return v if v not in (None, "", []) else default


def print_run(name: str, transcript_path: Path) -> None:
    print(f"\n{'═'*80}\n  {name}\n{'═'*80}")
    text = transcript_path.read_text()
    if USE_STUBS:
        _patch_for_stubs(name)
    try:
        res = start_intake(text)
    except Exception as e:
        print(f"  PIPELINE RAISED  {type(e).__name__}: {e}")
        return
    state = res["state"]
    payload = res["payload"] or {}

    print(f"  thread_id:        {res['thread_id']}")
    print(f"  status:           {res['status']}")
    print()
    print("  ── Extracted facts ──────────────────────────────────────────────")
    print(f"    parties:         {_fmt(state.get('parties'))}")
    print(f"    adverse_parties: {_fmt(state.get('adverse_parties'))}")
    print(f"    practice_area:   {_fmt(state.get('practice_area'))}")
    print(f"    claim_type:      {_fmt(state.get('claim_type'))}")
    print(f"    jurisdiction:    {_fmt(state.get('jurisdiction'))}")
    print(f"    incident_date:   {_fmt(state.get('incident_date'))}")
    print(f"    discovery_date:  {_fmt(state.get('discovery_date'))}")
    print(f"    claimed_amount:  {_fmt(state.get('claimed_amount'))}")
    print(f"    liability:       {_fmt(state.get('liability_strength'))}")
    print(f"    fact_summary:    {state.get('fact_summary') or '—'}")

    print()
    print("  ── Gates ────────────────────────────────────────────────────────")
    print(f"    conflict_hit:    {state.get('conflict_hit')}  "
          f"match: {_fmt(state.get('conflict_match'))}")
    print(f"    sol_status:      {state.get('sol_status')}  "
          f"deadline: {_fmt(state.get('sol_deadline'))}  "
          f"days_remaining: {state.get('sol_days_remaining')}")
    print(f"    accrual:         {_fmt(state.get('accrual_rule'))} from "
          f"{_fmt(state.get('accrual_date'))}")
    print(f"    terminal_reason: {_fmt(state.get('terminal_reason'))}")

    comps = state.get("comparables") or []
    print()
    print(f"  ── Retrieved comparables ({len(comps)}) ──────────────────────────")
    if not comps:
        print("    (none — halted before retrieval)")
    else:
        for i, c in enumerate(comps, 1):
            verdict = "WIN " if c.get("won") else "LOSS"
            print(
                f"    {i:>2}. [{c['matter_id']}] sim={c.get('similarity', 0):.3f}  "
                f"{verdict}  rec=${c.get('outcome_amount', 0):,.0f}  "
                f"cost=${c.get('cost_to_service', 0):,.0f}  "
                f"cont={c.get('contingency_rate', 0):.0%}  "
                f"({c.get('claim_type')} / {c.get('jurisdiction')})"
            )

    print()
    print("  ── Recommendation ───────────────────────────────────────────────")
    ev = state.get("expected_value")
    print(f"    label:           {state.get('recommendation')}")
    print(f"    expected_value:  {'$'+format(ev, ',.0f') if ev is not None else '—'}")
    bd = state.get("ev_breakdown") or {}
    if bd:
        print(f"      P(win)={bd.get('p_win', 0):.0%}  "
              f"E[recovery]=${bd.get('e_recovery', 0):,.0f}  "
              f"E[cost]=${bd.get('e_cost_to_service', 0):,.0f}  "
              f"contingency={bd.get('contingency_rate', 0):.0%}  "
              f"n={bd.get('n_comparables')}")
    print(f"    rationale:       {state.get('rationale') or '—'}")
    risks = state.get("risks") or []
    if risks:
        print(f"    risks:")
        for r in risks:
            print(f"      - {r}")

    # auto-resume with a stub human decision (mirror system recommendation) and persist
    sys_rec = state.get("recommendation") or "pass"
    human_dec = sys_rec if sys_rec in ("take", "pass") else "pass"
    out = resume_with_decision(
        res["thread_id"], human_dec, reviewer="smoketest",
        notes="auto-mirroring system recommendation in smoke test",
    )
    final = out["state"]
    print()
    print(f"  ── Persisted ────────────────────────────────────────────────────")
    print(f"    matter_ref:      {final.get('matter_ref')}")
    print(f"    human_decision:  {final.get('human_decision')}  "
          f"override: {final.get('human_override')}")


def main() -> int:
    transcripts_dir = ROOT / "data" / "sample_transcripts"
    for fname in TRANSCRIPTS:
        path = transcripts_dir / fname
        if not path.exists():
            print(f"missing transcript: {path}", file=sys.stderr)
            continue
        print_run(fname, path)
    return 0


if __name__ == "__main__":
    sys.exit(main())
