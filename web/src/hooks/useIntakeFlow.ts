"use client";

import { useCallback, useEffect, useState } from "react";
import {
  loadSampleTranscript,
  resumeIntake,
  startIntake,
} from "@/lib/api/intake";
import { createInitialPipelineSteps } from "@/lib/mock/simulate-intake";
import { REVIEWER_NAME_STORAGE_KEY } from "@/lib/storage-keys";
import { useDecisionLogContext } from "@/components/providers/DecisionLogProvider";
import type { IntakeInputMode } from "@/types/guided-intake";
import type { HumanDecision, IntakeStartResponse, SampleFileName } from "@/types/intake";
import type { IntakePhase, PipelineStep, PipelineStepId } from "@/types/ui";

function readStoredReviewerName(): string {
  if (typeof window === "undefined") {
    return "";
  }
  return window.localStorage.getItem(REVIEWER_NAME_STORAGE_KEY) ?? "";
}

function updatePipelineSteps(
  steps: PipelineStep[],
  activeStepId: PipelineStepId
): PipelineStep[] {
  const activeIndex = steps.findIndex((step) => step.id === activeStepId);

  return steps.map((step, index) => {
    if (index < activeIndex) {
      return { ...step, status: "complete" as const };
    }
    if (index === activeIndex) {
      return { ...step, status: "active" as const };
    }
    return { ...step, status: "pending" as const };
  });
}

function markAllStepsComplete(steps: PipelineStep[]): PipelineStep[] {
  return steps.map((step) => ({ ...step, status: "complete" as const }));
}

export function useIntakeFlow() {
  const { recordDecision } = useDecisionLogContext();
  const [phase, setPhase] = useState<IntakePhase>("idle");
  const [intakeMode, setIntakeMode] = useState<IntakeInputMode>("guided");
  const [transcript, setTranscript] = useState("");
  const [pipelineSteps, setPipelineSteps] = useState<PipelineStep[]>(
    createInitialPipelineSteps()
  );
  const [result, setResult] = useState<IntakeStartResponse | null>(null);
  const [completedState, setCompletedState] = useState<
    IntakeStartResponse["state"] | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [reviewerName, setReviewerNameState] = useState("");
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [flaggedForReview, setFlaggedForReview] = useState(false);
  const [flaggedMessage, setFlaggedMessage] = useState<string | null>(null);
  const [lastRecordedEntryId, setLastRecordedEntryId] = useState<string | null>(
    null
  );

  useEffect(() => {
    setReviewerNameState(readStoredReviewerName());
  }, []);

  const setReviewerName = useCallback((name: string) => {
    setReviewerNameState(name);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(REVIEWER_NAME_STORAGE_KEY, name);
    }
  }, []);

  const reset = useCallback(() => {
    setPhase("idle");
    setIntakeMode("guided");
    setTranscript("");
    setPipelineSteps(createInitialPipelineSteps());
    setResult(null);
    setCompletedState(null);
    setError(null);
    setIsLoadingSample(false);
    setIsSubmitting(false);
    setFlaggedForReview(false);
    setFlaggedMessage(null);
    setLastRecordedEntryId(null);
  }, []);

  const loadSample = useCallback(async (filename: SampleFileName) => {
    setIsLoadingSample(true);
    setError(null);
    try {
      const text = await loadSampleTranscript(filename);
      setTranscript(text);
      setIntakeMode("paste");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load sample transcript"
      );
      setPhase("error");
    } finally {
      setIsLoadingSample(false);
    }
  }, []);

  const runAnalysis = useCallback(async (transcriptOverride?: string) => {
    const source = (transcriptOverride ?? transcript).trim();
    if (!source) {
      return;
    }

    setTranscript(source);
    setError(null);
    setFlaggedMessage(null);
    setPhase("processing");
    setPipelineSteps(createInitialPipelineSteps());

    try {
      const response = await startIntake(source, (stepId) => {
        setPipelineSteps((current) => updatePipelineSteps(current, stepId));
      });

      setPipelineSteps((current) => markAllStepsComplete(current));
      setResult({ ...response, state: { ...response.state, transcript: source } });
      setPhase("review");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Intake analysis failed unexpectedly"
      );
      setPhase("error");
    }
  }, [transcript]);

  const submitDecision = useCallback(
    async (decision: HumanDecision) => {
      if (!result || !reviewerName.trim()) {
        return;
      }

      setIsSubmitting(true);
      setError(null);

      try {
        const response = await resumeIntake(
          {
            thread_id: result.thread_id,
            human_decision: decision,
            reviewer: reviewerName.trim(),
          },
          result
        );
        const updated = recordDecision(
          { ...result, state: response.state },
          decision
        );
        setLastRecordedEntryId(updated[0]?.id ?? null);
        setCompletedState(response.state);
        setFlaggedForReview(false);
        setPhase("completed");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to record decision"
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [result, reviewerName, recordDecision]
  );

  const flagForReview = useCallback(() => {
    if (!result || !reviewerName.trim()) {
      return;
    }

    const flaggedState = {
      ...result.state,
      reviewer: reviewerName.trim(),
      reviewer_notes: "Flagged for internal review",
    };

    const updated = recordDecision(
      { ...result, state: flaggedState },
      "flagged",
      {
        reviewer: reviewerName.trim(),
        reviewer_notes: "Flagged for internal review",
        matter_ref: null,
      }
    );

    setLastRecordedEntryId(updated[0]?.id ?? null);
    setFlaggedMessage(
      `Flagged for internal review by ${reviewerName.trim()}. Decision deferred — no take/pass recorded.`
    );
    setCompletedState(flaggedState);
    setFlaggedForReview(true);
    setPhase("completed");
  }, [reviewerName, result, recordDecision]);

  const retry = useCallback(() => {
    setError(null);
    if (result) {
      setPhase("review");
      return;
    }
    if (transcript.trim()) {
      void runAnalysis();
      return;
    }
    setPhase("idle");
  }, [result, transcript, runAnalysis]);

  return {
    phase,
    intakeMode,
    transcript,
    pipelineSteps,
    result,
    completedState,
    error,
    reviewerName,
    isLoadingSample,
    isSubmitting,
    flaggedForReview,
    flaggedMessage,
    lastRecordedEntryId,
    setTranscript,
    setIntakeMode,
    setReviewerName,
    loadSample,
    runAnalysis,
    submitDecision,
    flagForReview,
    reset,
    retry,
  };
}
