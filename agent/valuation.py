"""Deterministic expected-value math.

The LLM never produces the dollar figure — only the rationale. EV is
computed from the retrieved comparables so it's auditable:

  EV = E[recovery | won] * P(won) * mean_contingency_rate  -  E[cost_to_service]

`won` is read from each comparable's stored boolean — not inferred from
outcome_amount (design principle §7.2). The contingency rate is the mean
of the per-matter rates that actually applied, so EV uses the firm's real
realized take rather than a constant assumption.
"""
from __future__ import annotations

import os
from typing import Sequence

from agent.state import Comparable

MIN_EXPECTED_NET_USD = float(os.getenv("MIN_EXPECTED_NET_USD", "15000"))


def compute(comparables: Sequence[Comparable]) -> dict:
    """Return EV + the components that produced it. Raises on empty input."""
    if not comparables:
        raise ValueError("Cannot compute EV with no comparables.")

    wins = [c for c in comparables if c.won]
    p_win = len(wins) / len(comparables)
    e_recovery = sum(c.outcome_amount for c in wins) / len(wins) if wins else 0.0
    e_cost = sum(c.cost_to_service for c in comparables) / len(comparables)
    # Mean realized contingency over the wins (when contingency is what produced
    # the firm's fee). Fall back to the cohort-wide mean if every match was a loss.
    if wins:
        contingency_rate = sum(c.contingency_rate for c in wins) / len(wins)
    else:
        contingency_rate = (
            sum(c.contingency_rate for c in comparables) / len(comparables)
        )

    expected_net = e_recovery * p_win * contingency_rate - e_cost

    return {
        "expected_value": round(expected_net, 2),
        "p_win": round(p_win, 4),
        "e_recovery": round(e_recovery, 2),
        "e_cost_to_service": round(e_cost, 2),
        "contingency_rate": round(contingency_rate, 4),
        "n_comparables": len(comparables),
        "n_wins": len(wins),
    }


def base_recommendation(expected_value: float, sol_status: str) -> str:
    """Deterministic label before the LLM writes the rationale.

      - sol_status == 'borderline' → 'review' (urgency must be seen by a human)
      - EV >= MIN_EXPECTED_NET_USD → 'take'
      - else → 'pass'
    """
    if sol_status == "borderline":
        return "review"
    if expected_value >= MIN_EXPECTED_NET_USD:
        return "take"
    return "pass"
