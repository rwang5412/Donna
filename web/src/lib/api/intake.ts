import type {
  IntakeResumeRequest,
  IntakeResumeResponse,
  IntakeStartResponse,
} from "@/types/intake";
import { simulateIntake } from "@/lib/mock/simulate-intake";
import type { PipelineStepId } from "@/types/ui";

export async function startIntake(
  transcript: string,
  onStepChange?: (stepId: PipelineStepId) => void
): Promise<IntakeStartResponse> {
  return simulateIntake({ transcript, onStepChange });
}

export async function resumeIntake(
  request: IntakeResumeRequest,
  currentState: IntakeStartResponse
): Promise<IntakeResumeResponse> {
  const recommendation = currentState.state.recommendation;
  const humanOverride =
    recommendation !== null && request.human_decision !== recommendation;

  const updatedState = {
    ...currentState.state,
    human_decision: request.human_decision,
    human_override: humanOverride,
    reviewer: request.reviewer ?? null,
    reviewer_notes: request.notes ?? null,
    matter_ref: `MAT-${Date.now()}`,
  };

  return {
    thread_id: request.thread_id,
    status: "completed",
    payload: null,
    state: updatedState,
  };
}

export async function loadSampleTranscript(
  filename: string
): Promise<string> {
  const response = await fetch(`/samples/${filename}`);
  if (!response.ok) {
    throw new Error(`Failed to load sample: ${filename}`);
  }
  return response.text();
}
