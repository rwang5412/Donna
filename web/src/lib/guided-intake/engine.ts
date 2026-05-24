import { STEP_TRANSCRIPT_LABELS } from "@/lib/guided-intake/validation";
import type {
  ChatMessage,
  GuidedIntakeState,
  GuidedStepDefinition,
  GuidedStepId,
} from "@/types/guided-intake";

export function createMessageId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createInitialGuidedIntakeState(): GuidedIntakeState {
  const callerName = null;
  return {
    messages: [createScreenerMessage("greeting", callerName, "guided-screener-greeting")],
    currentStep: "greeting",
    callerName,
    isComplete: false,
  };
}

export const GUIDED_STEPS: GuidedStepDefinition[] = [
  {
    id: "greeting",
    prompt: () =>
      "Hello, thank you for reaching out to our firm. I'm with the intake team — I'll ask a few questions so we can review your matter. To start, could you tell me your name and the best phone number to reach you?",
    next: "incident",
  },
  {
    id: "incident",
    prompt: ({ callerName }) =>
      callerName
        ? `Thank you, ${callerName}. In your own words, can you walk me through what happened?`
        : "Thank you. In your own words, can you walk me through what happened?",
    next: "timing_location",
  },
  {
    id: "timing_location",
    prompt: () =>
      "When did this occur, and where did it happen — city and state if you know them?",
    next: "parties",
  },
  {
    id: "parties",
    prompt: () =>
      "Who do you believe was at fault, or what company, property owner, or organization was involved on the other side?",
    next: "injuries_damages",
  },
  {
    id: "injuries_damages",
    prompt: () =>
      "Can you describe your injuries, medical treatment so far, time missed from work, and any sense of the damages or bills involved?",
    next: "prior_counsel",
  },
  {
    id: "prior_counsel",
    prompt: () =>
      "Are you currently working with another attorney on this matter, or has any other firm reviewed this case?",
    next: "additional",
  },
  {
    id: "additional",
    prompt: () =>
      "Is there anything else we should know — witnesses, police or incident reports, photos, or contact from an insurer?",
    next: "complete",
  },
  {
    id: "complete",
    prompt: () =>
      "Thank you. I have what I need to begin screening. You can keep adding details below, or proceed to intake analysis when you're ready.",
    next: null,
  },
];

export function getStepDefinition(stepId: GuidedStepId): GuidedStepDefinition {
  const step = GUIDED_STEPS.find((s) => s.id === stepId);
  if (!step) {
    throw new Error(`Unknown guided step: ${stepId}`);
  }
  return step;
}

export function extractCallerName(text: string): string | null {
  const patterns = [
    /(?:my name is|i'm|i am)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i,
    /^([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)(?:,|\s+and|\s+my)/,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  return null;
}

export function messagesToTranscript(messages: ChatMessage[]): string {
  const lines = ["Intake call — prospective client.", ""];

  for (const message of messages) {
    if (message.role === "screener") {
      lines.push(`Screener: ${message.content}`);
    } else {
      const stepLabel =
        message.stepId && STEP_TRANSCRIPT_LABELS[message.stepId]
          ? ` (${STEP_TRANSCRIPT_LABELS[message.stepId]})`
          : "";
      lines.push(`Caller${stepLabel}: ${message.content}`);
    }
    lines.push("");
  }

  return lines.join("\n").trimEnd();
}

export function createScreenerMessage(
  stepId: GuidedStepId,
  callerName: string | null,
  id = createMessageId()
): ChatMessage {
  const step = getStepDefinition(stepId);
  return {
    id,
    role: "screener",
    content: step.prompt({ callerName }),
    stepId,
    createdAt:
      id === "guided-screener-greeting"
        ? "1970-01-01T00:00:00.000Z"
        : new Date().toISOString(),
  };
}

export function createCallerMessage(content: string): ChatMessage {
  return {
    id: createMessageId(),
    role: "caller",
    content: content.trim(),
    createdAt: new Date().toISOString(),
  };
}

export function followUpAcknowledgment(userText: string): string | null {
  const lower = userText.toLowerCase();
  if (lower.includes("?") && (lower.includes("legal") || lower.includes("should i"))) {
    return "I can't provide legal advice — I'm only gathering information for our intake team. An attorney will review everything you've shared.";
  }
  if (lower.includes("insurer") || lower.includes("insurance")) {
    return "Noted about the insurer contact. I'd recommend not giving a recorded statement until an attorney reviews your case.";
  }
  return null;
}

export function stepProgress(stepId: GuidedStepId): number {
  const index = GUIDED_STEPS.findIndex((s) => s.id === stepId);
  if (index < 0) return 0;
  return Math.round(((index + 1) / GUIDED_STEPS.length) * 100);
}
