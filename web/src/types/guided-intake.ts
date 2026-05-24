export type GuidedStepId =
  | "greeting"
  | "incident"
  | "timing_location"
  | "parties"
  | "injuries_damages"
  | "prior_counsel"
  | "additional"
  | "complete";

export type ChatRole = "screener" | "caller";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  stepId?: GuidedStepId;
  createdAt: string;
}

export type IntakeInputMode = "paste" | "guided";

export interface GuidedIntakeState {
  messages: ChatMessage[];
  currentStep: GuidedStepId;
  callerName: string | null;
  isComplete: boolean;
}

export interface GuidedStepDefinition {
  id: GuidedStepId;
  prompt: (ctx: { callerName: string | null }) => string;
  next: GuidedStepId | null;
}

export const GUIDED_STEP_ORDER: GuidedStepId[] = [
  "greeting",
  "incident",
  "timing_location",
  "parties",
  "injuries_damages",
  "prior_counsel",
  "additional",
  "complete",
];

export const REQUIRED_STEPS_FOR_ANALYSIS: GuidedStepId[] = [
  "greeting",
  "incident",
  "timing_location",
  "parties",
  "injuries_damages",
  "prior_counsel",
];
