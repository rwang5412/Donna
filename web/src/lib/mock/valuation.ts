import type { Comparable, EVBreakdown } from "@/types/intake";
import type { SOLStatus } from "@/types/intake";

const MIN_EXPECTED_NET_USD = 15_000;

export function computeEv(comparables: Comparable[]): EVBreakdown {
  if (comparables.length === 0) {
    return {
      expected_value: 0,
      p_win: 0,
      e_recovery: 0,
      e_cost_to_service: 0,
      contingency_rate: 0.33,
      n_comparables: 0,
      n_wins: 0,
    };
  }

  const wins = comparables.filter((c) => c.won);
  const pWin = wins.length / comparables.length;
  const eRecovery =
    wins.length > 0
      ? wins.reduce((sum, c) => sum + c.outcome_amount, 0) / wins.length
      : 0;
  const eCost =
    comparables.reduce((sum, c) => sum + c.cost_to_service, 0) /
    comparables.length;
  const contingencyRate =
    wins.length > 0
      ? wins.reduce((sum, c) => sum + c.contingency_rate, 0) / wins.length
      : comparables.reduce((sum, c) => sum + c.contingency_rate, 0) /
        comparables.length;

  const expectedNet = eRecovery * pWin * contingencyRate - eCost;

  return {
    expected_value: Math.round(expectedNet * 100) / 100,
    p_win: Math.round(pWin * 10_000) / 10_000,
    e_recovery: Math.round(eRecovery * 100) / 100,
    e_cost_to_service: Math.round(eCost * 100) / 100,
    contingency_rate: Math.round(contingencyRate * 10_000) / 10_000,
    n_comparables: comparables.length,
    n_wins: wins.length,
  };
}

export function baseRecommendation(
  expectedValue: number,
  solStatus: SOLStatus | null | undefined
): "take" | "pass" | "review" {
  if (solStatus === "borderline") {
    return "review";
  }
  if (expectedValue >= MIN_EXPECTED_NET_USD) {
    return "take";
  }
  return "pass";
}
