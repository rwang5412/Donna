import type {
  Comparable,
  ExtractedFacts,
  LiabilityStrength,
  ScenarioId,
} from "@/types/intake";

const COHORT_BASELINES: Record<
  string,
  { claimedAmount: number; templates: Comparable[] }
> = {
  motor_vehicle: {
    claimedAmount: 250_000,
    templates: [
      {
        matter_id: "M-01482",
        summary:
          "Rear-end collision with admitted distraction; herniated disc and wrist fracture.",
        practice_area: "personal_injury",
        claim_type: "motor_vehicle",
        jurisdiction: "California",
        forum: "San Francisco Superior Court",
        won: true,
        outcome_amount: 485_000,
        cost_to_service: 14_200,
        contingency_rate: 0.33,
        fee_model: "contingency",
        similarity: 0.91,
      },
      {
        matter_id: "M-01107",
        summary:
          "Commercial truck rear-end; strong liability, significant medical specials.",
        practice_area: "personal_injury",
        claim_type: "motor_vehicle",
        jurisdiction: "California",
        forum: "Alameda Superior Court",
        won: true,
        outcome_amount: 312_000,
        cost_to_service: 11_800,
        contingency_rate: 0.33,
        fee_model: "contingency",
        similarity: 0.87,
      },
      {
        matter_id: "M-00934",
        summary:
          "Delivery vehicle collision; moderate injuries, settled pre-trial.",
        practice_area: "personal_injury",
        claim_type: "motor_vehicle",
        jurisdiction: "California",
        forum: "San Mateo Superior Court",
        won: true,
        outcome_amount: 198_000,
        cost_to_service: 9_600,
        contingency_rate: 0.33,
        fee_model: "contingency",
        similarity: 0.82,
      },
      {
        matter_id: "M-00811",
        summary:
          "Lane-change sideswipe; concussion and knee injury, dashcam corroboration.",
        practice_area: "personal_injury",
        claim_type: "motor_vehicle",
        jurisdiction: "California",
        forum: "Alameda Superior Court",
        won: true,
        outcome_amount: 265_000,
        cost_to_service: 10_400,
        contingency_rate: 0.33,
        fee_model: "contingency",
        similarity: 0.79,
      },
      {
        matter_id: "M-00755",
        summary:
          "Intersection collision; disputed liability, moderate soft-tissue injuries.",
        practice_area: "personal_injury",
        claim_type: "motor_vehicle",
        jurisdiction: "California",
        forum: "Santa Clara Superior Court",
        won: false,
        outcome_amount: 0,
        cost_to_service: 8_900,
        contingency_rate: 0.33,
        fee_model: "contingency",
        similarity: 0.74,
      },
    ],
  },
  surgical_error: {
    claimedAmount: 750_000,
    templates: [
      {
        matter_id: "M-02001",
        summary: "Surgical malpractice with bowel perforation; high damages.",
        practice_area: "medical_malpractice",
        claim_type: "surgical_error",
        jurisdiction: "New York",
        forum: "New York Supreme Court",
        won: true,
        outcome_amount: 890_000,
        cost_to_service: 68_000,
        contingency_rate: 0.33,
        fee_model: "contingency",
        similarity: 0.88,
      },
      {
        matter_id: "M-01844",
        summary: "Hospital negligence; sepsis following routine procedure.",
        practice_area: "medical_malpractice",
        claim_type: "surgical_error",
        jurisdiction: "New York",
        forum: "New York Supreme Court",
        won: false,
        outcome_amount: 0,
        cost_to_service: 52_000,
        contingency_rate: 0.33,
        fee_model: "contingency",
        similarity: 0.84,
      },
      {
        matter_id: "M-01602",
        summary: "Post-operative complication; mixed liability.",
        practice_area: "medical_malpractice",
        claim_type: "surgical_error",
        jurisdiction: "New York",
        forum: "Kings County Supreme Court",
        won: true,
        outcome_amount: 425_000,
        cost_to_service: 45_000,
        contingency_rate: 0.33,
        fee_model: "contingency",
        similarity: 0.79,
      },
    ],
  },
  slip_and_fall: {
    claimedAmount: 85_000,
    templates: [
      {
        matter_id: "M-00712",
        summary: "Slip and fall at retail store; rotator cuff tear.",
        practice_area: "premises_liability",
        claim_type: "slip_and_fall",
        jurisdiction: "California",
        forum: "Los Angeles Superior Court",
        won: true,
        outcome_amount: 95_000,
        cost_to_service: 8_200,
        contingency_rate: 0.33,
        fee_model: "contingency",
        similarity: 0.93,
      },
      {
        matter_id: "M-00589",
        summary: "Wet floor premises claim; shoulder injury.",
        practice_area: "premises_liability",
        claim_type: "slip_and_fall",
        jurisdiction: "California",
        forum: "Los Angeles Superior Court",
        won: true,
        outcome_amount: 72_000,
        cost_to_service: 7_100,
        contingency_rate: 0.33,
        fee_model: "contingency",
        similarity: 0.86,
      },
      {
        matter_id: "M-00421",
        summary: "Grocery store fall; moderate soft tissue injuries.",
        practice_area: "premises_liability",
        claim_type: "slip_and_fall",
        jurisdiction: "California",
        forum: "Orange County Superior Court",
        won: false,
        outcome_amount: 0,
        cost_to_service: 5_400,
        contingency_rate: 0.33,
        fee_model: "contingency",
        similarity: 0.81,
      },
    ],
  },
  general_injury: {
    claimedAmount: 120_000,
    templates: [
      {
        matter_id: "M-01301",
        summary: "General negligence claim; moderate injuries, mixed liability.",
        practice_area: "personal_injury",
        claim_type: "general_injury",
        jurisdiction: "California",
        forum: "San Diego Superior Court",
        won: true,
        outcome_amount: 156_000,
        cost_to_service: 9_800,
        contingency_rate: 0.33,
        fee_model: "contingency",
        similarity: 0.85,
      },
      {
        matter_id: "M-01244",
        summary: "Workplace-adjacent injury; limited documentation.",
        practice_area: "personal_injury",
        claim_type: "general_injury",
        jurisdiction: "California",
        forum: "San Diego Superior Court",
        won: false,
        outcome_amount: 0,
        cost_to_service: 7_600,
        contingency_rate: 0.33,
        fee_model: "contingency",
        similarity: 0.78,
      },
      {
        matter_id: "M-01198",
        summary: "Third-party negligence; soft tissue and wage loss.",
        practice_area: "personal_injury",
        claim_type: "general_injury",
        jurisdiction: "California",
        forum: "Riverside Superior Court",
        won: true,
        outcome_amount: 118_000,
        cost_to_service: 8_400,
        contingency_rate: 0.33,
        fee_model: "contingency",
        similarity: 0.72,
      },
    ],
  },
};

function targetWinRate(liability: LiabilityStrength | null | undefined): number {
  switch (liability) {
    case "strong":
      return 0.8;
    case "weak":
      return 0.4;
    case "moderate":
    default:
      return 0.6;
  }
}

function scaleFactor(
  claimedAmount: number | null | undefined,
  baseline: number
): number {
  const anchor = claimedAmount ?? baseline * 0.45;
  const raw = anchor / baseline;
  return Math.max(0.2, Math.min(2.5, raw));
}

function applyWinProfile(
  comparables: Comparable[],
  liability: LiabilityStrength | null | undefined
): Comparable[] {
  const target = targetWinRate(liability);
  const sorted = [...comparables].sort((a, b) => b.similarity - a.similarity);
  const winCount = Math.max(
    1,
    Math.min(sorted.length, Math.round(sorted.length * target))
  );

  return sorted.map((comp, index) => ({
    ...comp,
    won: index < winCount,
    outcome_amount: index < winCount ? comp.outcome_amount : 0,
  }));
}

export function generateComparables(
  extracted: Partial<ExtractedFacts>,
  scenarioId: ScenarioId
): Comparable[] {
  if (scenarioId !== "clean") {
    return [];
  }

  const claimType = extracted.claim_type ?? "motor_vehicle";
  const cohort =
    COHORT_BASELINES[claimType] ?? COHORT_BASELINES.motor_vehicle;
  const scale = scaleFactor(extracted.claimed_amount, cohort.claimedAmount);
  const jurisdiction = extracted.jurisdiction ?? "California";
  const practiceArea = extracted.practice_area ?? cohort.templates[0].practice_area;

  const scaled = cohort.templates.map((template) => ({
    ...template,
    practice_area: practiceArea,
    claim_type: claimType,
    jurisdiction,
    forum: extracted.forum ?? template.forum,
    outcome_amount: template.won
      ? Math.round(template.outcome_amount * scale)
      : 0,
    cost_to_service: Math.round(template.cost_to_service * (0.85 + scale * 0.15)),
    similarity: Math.min(
      0.98,
      template.similarity + (scale - 1) * 0.04
    ),
  }));

  return applyWinProfile(scaled, extracted.liability_strength);
}
