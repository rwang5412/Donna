"""Command-line entry point.

  python -m agent.cli verify                  Check that the four data files load
  python -m agent.cli seed                    Index closed historical matters into Chroma
  python -m agent.cli run <transcript.txt>    Run intake; pause at human_review
  python -m agent.cli run <t.txt> --decision take|pass --reviewer "..."
                                              Run + immediately resume in one shot
  python -m agent.cli resume <thread_id> --decision ...
                                              Resume a paused intake by thread_id
  python -m agent.cli reconcile               Predicted-vs-realized cohort report
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()


def cmd_verify(_: argparse.Namespace) -> int:
    from agent.seed_data import verify_reference_data
    info = verify_reference_data()
    print(json.dumps(info, indent=2))
    missing = [k for k, v in info.items() if not v["present"]]
    if missing:
        print(f"\nMissing reference files: {missing}", file=sys.stderr)
        return 1
    return 0


def cmd_seed(_: argparse.Namespace) -> int:
    from agent.seed_data import seed, verify_reference_data
    info = verify_reference_data()
    missing = [k for k, v in info.items() if not v["present"]]
    if missing:
        print(f"error: missing reference data: {missing}", file=sys.stderr)
        return 2
    result = seed(reset=True)
    print(f"Embedder:                 {result['embedder']}")
    print(f"Closed matters indexed:   {result['chroma_closed_matters_indexed']}")
    print(f"Firm party index entries: {info['firm_parties']['rows']}")
    print(f"SOL rules:                {info['sol_rules']['rows']}")
    print(f"Matter store rows:        {info['matter_store']['rows']}")
    return 0


def _print_review_payload(thread_id: str, payload: dict) -> None:
    print()
    print(f"━━━ Intake recommendation (thread {thread_id}) ━━━")
    if payload.get("terminal_reason"):
        print(f"HALTED: {payload['terminal_reason']}")
    print(f"  Recommendation:   {payload.get('recommendation')}")
    ev = payload.get("expected_value")
    if ev is not None:
        print(f"  Expected value:   ${ev:,.0f}")
    bd = payload.get("ev_breakdown") or {}
    if bd:
        print(
            f"    P(win)={bd.get('p_win', 0):.0%}  "
            f"E[recovery]=${bd.get('e_recovery', 0):,.0f}  "
            f"E[cost]=${bd.get('e_cost_to_service', 0):,.0f}  "
            f"contingency={bd.get('contingency_rate', 0):.0%}  "
            f"n={bd.get('n_comparables')}"
        )
    print(
        f"  SOL:              {payload.get('sol_status')} "
        f"(deadline {payload.get('sol_deadline')}, "
        f"{payload.get('sol_days_remaining')} days)"
    )
    if payload.get("conflict_hit"):
        print(f"  Conflict:         {payload.get('conflict_match')}")
    if payload.get("rationale"):
        print(f"\n  Rationale:\n    {payload['rationale']}")
    if payload.get("risks"):
        print(f"\n  Risks:")
        for r in payload["risks"]:
            print(f"    - {r}")
    print()
    print("Resume with:")
    print(f"  python -m agent.cli resume {thread_id} --decision take|pass --reviewer \"<name>\"")
    print()


def cmd_run(args: argparse.Namespace) -> int:
    from agent.pipeline import resume_with_decision, start_intake
    path = Path(args.transcript)
    if not path.exists():
        print(f"error: transcript file not found: {path}", file=sys.stderr)
        return 2
    transcript = path.read_text()

    try:
        result = start_intake(transcript)
    except Exception as e:  # noqa: BLE001
        print(f"\nPipeline raised: {type(e).__name__}: {e}", file=sys.stderr)
        print("(by design — see principle §7.5: no silent fallbacks)", file=sys.stderr)
        return 3

    thread_id = result["thread_id"]
    if result["status"] != "needs_review":
        print(f"Pipeline completed without pausing for review. Thread: {thread_id}")
        print(json.dumps(result["state"], indent=2, default=str))
        return 0

    _print_review_payload(thread_id, result["payload"])
    if args.decision:
        result2 = resume_with_decision(
            thread_id, args.decision, reviewer=args.reviewer, notes=args.notes
        )
        state = result2["state"]
        print(
            f"Decision recorded: {state.get('human_decision')}  "
            f"override={state.get('human_override')}  "
            f"matter_ref={state.get('matter_ref')}"
        )
    return 0


def cmd_resume(args: argparse.Namespace) -> int:
    from agent.pipeline import resume_with_decision
    result = resume_with_decision(
        args.thread_id, args.decision, reviewer=args.reviewer, notes=args.notes
    )
    state = result["state"]
    print(
        f"Decision recorded: {state.get('human_decision')}  "
        f"override={state.get('human_override')}  "
        f"matter_ref={state.get('matter_ref')}"
    )
    return 0


def cmd_reconcile(_: argparse.Namespace) -> int:
    from agent.trainer import format_report, reconcile
    print(format_report(reconcile()))
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="agent.cli")
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("verify", help="Check the four reference data files exist + parse")
    sub.add_parser("seed", help="Index closed historical matters into Chroma")
    pr = sub.add_parser("run", help="Run intake on a transcript file")
    pr.add_argument("transcript")
    pr.add_argument("--decision", choices=["take", "pass"], default=None)
    pr.add_argument("--reviewer", default=None)
    pr.add_argument("--notes", default=None)
    pres = sub.add_parser("resume", help="Resume a paused intake")
    pres.add_argument("thread_id")
    pres.add_argument("--decision", choices=["take", "pass"], required=True)
    pres.add_argument("--reviewer", default=None)
    pres.add_argument("--notes", default=None)
    sub.add_parser("reconcile", help="Predicted-vs-realized cohort report")
    return p


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    return {
        "verify": cmd_verify,
        "seed": cmd_seed,
        "run": cmd_run,
        "resume": cmd_resume,
        "reconcile": cmd_reconcile,
    }[args.cmd](args)


if __name__ == "__main__":
    sys.exit(main())
