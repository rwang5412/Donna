"""Trainer loop — batch reconciliation, not online learning.

The honest constraint (design doc §6): the profitability label arrives months
after intake, so there's nothing to update at runtime. This module reads
data/matter_store.json (single source of truth) and reports:

  - per-cohort (claim_type × jurisdiction) predicted-vs-realized
  - cohorts where the firm is systematically losing money
  - human-override audit trail

It does NOT auto-update any priors — recalibration is a HITL decision.
"""
from __future__ import annotations

import json
import statistics
from collections import defaultdict
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
MATTER_STORE_PATH = DATA_DIR / "matter_store.json"


def _read_store() -> list[dict]:
    if not MATTER_STORE_PATH.exists():
        return []
    data = json.loads(MATTER_STORE_PATH.read_text())
    if not isinstance(data, list):
        raise RuntimeError(f"{MATTER_STORE_PATH} is not a JSON list.")
    return data


def _cohort_key(row: dict) -> tuple[str, str]:
    cs = row.get("case_state") or {}
    return (cs.get("claim_type") or "unknown", cs.get("jurisdiction") or "unknown")


def _net_to_firm(row: dict) -> float | None:
    """Realized net to firm: fee_recovery - cost_to_service. Returns None if
    either is missing (matter not yet closed)."""
    fee = row.get("realized_fee_recovery")
    cost = row.get("realized_cost_to_service")
    if fee is None or cost is None:
        return None
    return float(fee) - float(cost)


def reconcile() -> dict:
    rows = _read_store()
    accepted = [
        r for r in rows
        if r.get("human_decision") == "take" and not r.get("terminal_reason")
    ]

    cohorts: dict[tuple[str, str], dict] = defaultdict(lambda: {
        "n_accepted": 0,
        "n_with_outcome": 0,
        "predicted_evs": [],
        "realized_nets": [],
        "n_profitable": 0,
        "n_losses": 0,
        "n_wins": 0,
    })

    for r in accepted:
        c = cohorts[_cohort_key(r)]
        c["n_accepted"] += 1
        if r.get("predicted_ev") is not None:
            c["predicted_evs"].append(float(r["predicted_ev"]))
        net = _net_to_firm(r)
        if net is not None:
            c["n_with_outcome"] += 1
            c["realized_nets"].append(net)
            if net >= 0:
                c["n_profitable"] += 1
            else:
                c["n_losses"] += 1
            if r.get("won"):
                c["n_wins"] += 1

    report_rows = []
    for (claim, juris), c in sorted(cohorts.items()):
        pred_mean = round(statistics.mean(c["predicted_evs"]), 2) if c["predicted_evs"] else None
        real_mean = round(statistics.mean(c["realized_nets"]), 2) if c["realized_nets"] else None
        err = round(pred_mean - real_mean, 2) if (pred_mean is not None and real_mean is not None) else None
        profit_rate = (
            round(c["n_profitable"] / c["n_with_outcome"], 3)
            if c["n_with_outcome"] else None
        )
        win_rate = (
            round(c["n_wins"] / c["n_with_outcome"], 3)
            if c["n_with_outcome"] else None
        )
        report_rows.append({
            "claim_type": claim,
            "jurisdiction": juris,
            "n_accepted": c["n_accepted"],
            "n_with_outcome": c["n_with_outcome"],
            "predicted_mean": pred_mean,
            "realized_mean": real_mean,
            "prediction_error": err,
            "profit_rate": profit_rate,
            "win_rate": win_rate,
            "flag_loss_making": bool(
                c["n_with_outcome"] >= 5 and profit_rate is not None and profit_rate < 0.4
            ),
        })

    overrides = [
        {
            "matter_id": r.get("matter_id"),
            "system_recommendation": r.get("predicted_recommendation"),
            "human_decision": r.get("human_decision"),
            "claim_type": (r.get("case_state") or {}).get("claim_type"),
            "jurisdiction": (r.get("case_state") or {}).get("jurisdiction"),
        }
        for r in rows if r.get("human_override")
    ]

    return {
        "n_total": len(rows),
        "n_accepted": len(accepted),
        "n_with_outcome": sum(c["n_with_outcome"] for c in cohorts.values()),
        "cohorts": report_rows,
        "overrides": overrides,
    }


def format_report(report: dict) -> str:
    lines = []
    lines.append(f"Matters in store:    {report['n_total']}")
    lines.append(f"  accepted:          {report['n_accepted']}")
    lines.append(f"  with realized:     {report['n_with_outcome']}")
    lines.append("")
    lines.append(
        f"{'Claim':<26} {'Juris':<14} {'n':>4} {'real':>4} "
        f"{'pred $':>12} {'real $':>12} {'err $':>12} {'win%':>6} {'prof%':>6} {'flag':>5}"
    )
    lines.append("-" * 112)
    for r in report["cohorts"]:
        pred = f"{r['predicted_mean']:,.0f}" if r["predicted_mean"] is not None else "—"
        real = f"{r['realized_mean']:,.0f}" if r["realized_mean"] is not None else "—"
        err = f"{r['prediction_error']:,.0f}" if r["prediction_error"] is not None else "—"
        win = f"{r['win_rate']*100:.0f}%" if r["win_rate"] is not None else "—"
        prof = f"{r['profit_rate']*100:.0f}%" if r["profit_rate"] is not None else "—"
        flag = "LOSS" if r["flag_loss_making"] else ""
        lines.append(
            f"{r['claim_type']:<26} {r['jurisdiction']:<14} "
            f"{r['n_accepted']:>4} {r['n_with_outcome']:>4} "
            f"{pred:>12} {real:>12} {err:>12} {win:>6} {prof:>6} {flag:>5}"
        )
    if report["overrides"]:
        lines.append("")
        lines.append("Human overrides (system → human):")
        for o in report["overrides"][:25]:
            lines.append(
                f"  {o['matter_id']}  {o['system_recommendation']} → {o['human_decision']}  "
                f"({o.get('claim_type')}/{o.get('jurisdiction')})"
            )
        if len(report["overrides"]) > 25:
            lines.append(f"  ... and {len(report['overrides']) - 25} more")
    return "\n".join(lines)
