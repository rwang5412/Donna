export type IntakePhase =
  | "idle"
  | "processing"
  | "review"
  | "completed"
  | "error";

export type PipelineStepId =
  | "extract"
  | "conflicts"
  | "sol"
  | "comparables"
  | "ev";

export type PipelineStepStatus = "pending" | "active" | "complete";

export interface PipelineStep {
  id: PipelineStepId;
  label: string;
  description: string;
  status: PipelineStepStatus;
}

export type SemanticStatus = "clear" | "review" | "blocked";
