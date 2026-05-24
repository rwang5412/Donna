import type { Recommendation, SOLStatus } from "@/types/intake";
import type { SemanticStatus } from "@/types/ui";

export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "—";
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatRecommendation(
  recommendation: Recommendation | null | undefined
): string {
  if (!recommendation) {
    return "—";
  }
  return recommendation.toUpperCase();
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "—";
  }
  return `${(value * 100).toFixed(1)}%`;
}

export function formatSOL(
  status: SOLStatus | null | undefined,
  daysRemaining: number | null | undefined
): string {
  if (status === "expired") {
    return "EXPIRED";
  }
  if (status === "borderline" && daysRemaining !== null && daysRemaining !== undefined) {
    return `BORDERLINE — ${daysRemaining} Days Remaining`;
  }
  if (daysRemaining !== null && daysRemaining !== undefined) {
    return `${daysRemaining} Days Remaining`;
  }
  return "—";
}

export function formatConflict(
  conflictHit: boolean | null | undefined,
  conflictMatch: string | null | undefined
): string {
  if (conflictHit && conflictMatch) {
    return `CONFLICT: ${conflictMatch}`;
  }
  if (conflictHit) {
    return "CONFLICT";
  }
  return "CLEAR";
}

export function solSemanticStatus(
  status: SOLStatus | null | undefined
): SemanticStatus {
  if (status === "expired") {
    return "blocked";
  }
  if (status === "borderline") {
    return "review";
  }
  return "clear";
}

export function conflictSemanticStatus(
  conflictHit: boolean | null | undefined
): SemanticStatus {
  if (conflictHit) {
    return "blocked";
  }
  return "clear";
}

export function recommendationSemanticStatus(
  recommendation: Recommendation | null | undefined
): SemanticStatus {
  if (recommendation === "pass") {
    return "blocked";
  }
  if (recommendation === "review") {
    return "review";
  }
  return "clear";
}

export function semanticStatusClasses(status: SemanticStatus): string {
  switch (status) {
    case "blocked":
      return "status-blocked border";
    case "review":
      return "status-review border";
    case "clear":
      return "status-clear border";
  }
}

export function semanticAccentClass(status: SemanticStatus): string {
  switch (status) {
    case "blocked":
      return "accent-blocked";
    case "review":
      return "accent-review";
    case "clear":
      return "accent-clear";
  }
}

export function formatClaimType(claimType: string | null | undefined): string {
  if (!claimType) {
    return "—";
  }
  return claimType
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatList(values: string[] | null | undefined): string {
  if (!values || values.length === 0) {
    return "—";
  }
  return values.join(", ");
}
