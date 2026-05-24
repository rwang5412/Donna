import type { GuidedStepId } from "@/types/guided-intake";

const MIN_LENGTH: Partial<Record<GuidedStepId, number>> = {
  greeting: 3,
  incident: 15,
  timing_location: 5,
  parties: 3,
  injuries_damages: 10,
  prior_counsel: 2,
  additional: 2,
};

const RETRY_PROMPTS: Partial<Record<GuidedStepId, string>> = {
  greeting:
    "I need a bit more to get started — could you share your name and a phone number where we can reach you?",
  incident:
    "Could you walk me through what happened in a little more detail? Even a brief summary helps.",
  timing_location:
    "When did this happen, and where — city and state if you know them?",
  parties:
    "Who do you believe was at fault, or what company or organization was involved?",
  injuries_damages:
    "Can you describe your injuries, treatment, missed work, or any bills so far?",
  prior_counsel:
    "Are you currently represented by another attorney, or has another firm reviewed this matter?",
  additional:
    "Feel free to share any other details — witnesses, reports, photos, or insurer contact.",
};

export function validateStepAnswer(
  stepId: GuidedStepId,
  text: string
): string | null {
  const trimmed = text.trim();
  const minLength = MIN_LENGTH[stepId];

  if (minLength !== undefined && trimmed.length < minLength) {
    return RETRY_PROMPTS[stepId] ?? "Could you add a bit more detail?";
  }

  return null;
}

export const STEP_TRANSCRIPT_LABELS: Record<GuidedStepId, string> = {
  greeting: "Contact",
  incident: "Incident",
  timing_location: "When & Where",
  parties: "Parties",
  injuries_damages: "Damages",
  prior_counsel: "Prior Counsel",
  additional: "Additional",
  complete: "Complete",
};
