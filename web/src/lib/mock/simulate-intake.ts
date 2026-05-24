import type { IntakeStartResponse } from "@/types/intake";
import type { PipelineStepId } from "@/types/ui";
import { buildScenarioFromTranscript } from "@/lib/mock/scenarios";

const STEP_DELAYS_MS: Record<PipelineStepId, number> = {
  extract: 700,
  conflicts: 650,
  sol: 600,
  comparables: 750,
  ev: 800,
};

const STEP_ORDER: PipelineStepId[] = [
  "extract",
  "conflicts",
  "sol",
  "comparables",
  "ev",
];

export interface SimulateIntakeOptions {
  transcript: string;
  onStepChange?: (stepId: PipelineStepId) => void;
  shouldFail?: boolean;
  failAtStep?: PipelineStepId;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function simulateIntake(
  options: SimulateIntakeOptions
): Promise<IntakeStartResponse> {
  const { transcript, onStepChange, shouldFail, failAtStep } = options;

  for (const stepId of STEP_ORDER) {
    onStepChange?.(stepId);
    await delay(STEP_DELAYS_MS[stepId]);

    if (shouldFail && failAtStep === stepId) {
      throw new Error(`Pipeline failed at step: ${stepId}`);
    }
  }

  return buildScenarioFromTranscript(transcript);
}

export function createInitialPipelineSteps() {
  return [
    {
      id: "extract" as const,
      label: "Extracting Facts",
      description: "Structured entity extraction from raw transcript",
      status: "pending" as const,
    },
    {
      id: "conflicts" as const,
      label: "Checking Conflicts",
      description: "Rule-based conflict index lookup against firm parties",
      status: "pending" as const,
    },
    {
      id: "sol" as const,
      label: "Calculating SOL",
      description: "Deterministic statute-of-limitations computation",
      status: "pending" as const,
    },
    {
      id: "comparables" as const,
      label: "Retrieving Comparables",
      description: "Local RAG retrieval from historical matter store",
      status: "pending" as const,
    },
    {
      id: "ev" as const,
      label: "Computing Expected Value",
      description: "Auditable EV math from comparable cohort — not LLM output",
      status: "pending" as const,
    },
  ];
}
