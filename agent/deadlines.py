"""Statute-of-limitations engine.

Reads rules from data/sol_rules.json (the canonical reference table). Each
rule:
  {claim_type, jurisdiction, limitation_period_days, accrual_rule,
   borderline_margin_days}

The node is deterministic: missing legally-required input raises
SOLDataMissing rather than guessing (design principle §7.5). Specifically:
  - no incident_date           → raise
  - claim_type/jurisdiction not in table → raise
  - rule uses discovery_date and no discovery_date provided → raise
"""
from __future__ import annotations

import json
import os
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Literal, Optional

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
SOL_RULES_PATH = DATA_DIR / "sol_rules.json"

SOLStatus = Literal["clear", "borderline", "expired"]
AccrualRule = Literal["incident_date", "discovery_date"]


class SOLDataMissing(ValueError):
    """Raised when SOL math cannot proceed."""


_rules_cache: Optional[dict[tuple[str, str], dict]] = None


def _load_rules() -> dict[tuple[str, str], dict]:
    global _rules_cache
    if _rules_cache is not None:
        return _rules_cache
    if not SOL_RULES_PATH.exists():
        raise SOLDataMissing(
            f"SOL rules table missing at {SOL_RULES_PATH}. "
            "Cannot compute filing deadlines."
        )
    rows = json.loads(SOL_RULES_PATH.read_text())
    _rules_cache = {(_norm(r["claim_type"]), _norm(r["jurisdiction"])): r for r in rows}
    return _rules_cache


def _norm(s: str) -> str:
    return (s or "").strip().lower()


def _today() -> date:
    pinned = os.getenv("INTAKE_TODAY")
    if pinned:
        return datetime.strptime(pinned, "%Y-%m-%d").date()
    return date.today()


def _parse_iso(s: str) -> date:
    return datetime.strptime(s, "%Y-%m-%d").date()


def lookup_rule(jurisdiction: str, claim_type: str) -> dict:
    rules = _load_rules()
    key = (_norm(claim_type), _norm(jurisdiction))
    if key not in rules:
        raise SOLDataMissing(
            f"No SOL rule for claim_type={claim_type!r} jurisdiction={jurisdiction!r}. "
            f"Extend data/sol_rules.json."
        )
    return rules[key]


def compute_status(
    incident_date: Optional[str],
    claim_type: Optional[str],
    jurisdiction: Optional[str],
    discovery_date: Optional[str] = None,
) -> dict:
    """Returns {status, deadline, days_remaining, accrual_rule, accrual_date,
    limitation_period_days, borderline_margin_days}.

    Throws SOLDataMissing on any precondition failure."""
    if not incident_date:
        raise SOLDataMissing("incident_date is required to compute the filing deadline.")
    if not claim_type:
        raise SOLDataMissing("claim_type is required.")
    if not jurisdiction:
        raise SOLDataMissing("jurisdiction is required.")

    rule = lookup_rule(jurisdiction, claim_type)
    accrual_rule: AccrualRule = rule["accrual_rule"]

    if accrual_rule == "incident_date":
        accrual_date_str = incident_date
    elif accrual_rule == "discovery_date":
        if not discovery_date:
            raise SOLDataMissing(
                f"SOL rule for {claim_type}/{jurisdiction} accrues from discovery_date, "
                f"but no discovery_date was extracted. Cannot compute deadline."
            )
        accrual_date_str = discovery_date
    else:
        raise SOLDataMissing(f"Unknown accrual_rule {accrual_rule!r}.")

    try:
        accrual = _parse_iso(accrual_date_str)
    except ValueError as e:
        raise SOLDataMissing(
            f"{accrual_rule} {accrual_date_str!r} is not ISO YYYY-MM-DD."
        ) from e

    days = int(rule["limitation_period_days"])
    margin = int(rule["borderline_margin_days"])
    deadline = accrual + timedelta(days=days)
    today = _today()
    days_remaining = (deadline - today).days

    if days_remaining < 0:
        status: SOLStatus = "expired"
    elif days_remaining <= margin:
        status = "borderline"
    else:
        status = "clear"

    return {
        "status": status,
        "deadline": deadline.isoformat(),
        "days_remaining": days_remaining,
        "accrual_rule": accrual_rule,
        "accrual_date": accrual_date_str,
        "limitation_period_days": days,
        "borderline_margin_days": margin,
    }
