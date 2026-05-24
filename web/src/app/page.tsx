"use client";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { CompletedView } from "@/components/intake/CompletedView";
import { IntakeInputView } from "@/components/intake/IntakeInputView";
import { ProcessingView } from "@/components/intake/ProcessingView";
import { ReviewDashboard } from "@/components/intake/ReviewDashboard";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { PhaseTransition } from "@/components/ui/PhaseTransition";
import { useIntakeFlow } from "@/hooks/useIntakeFlow";

const PAGE_COPY = {
  idle: {
    eyebrow: "Step 1",
    title: "New Intake",
    description:
      "Start with a guided conversation or paste an existing call transcript. Donna compiles responses into an auditable intake file before screening.",
  },
  processing: {
    eyebrow: "Step 2",
    title: "Running Intake Pipeline",
    description:
      "Each step executes a defined node in the LangGraph workflow. Legal math is computed deterministically.",
  },
  review: {
    eyebrow: "Step 3",
    title: "Attorney Review",
    description:
      "Review the AI recommendation against source transcript and structured output. Your decision closes the human-in-the-loop step.",
  },
  completed: {
    eyebrow: "Complete",
    title: "Decision Recorded",
    description:
      "Intake screening complete. Start a new intake to run another analysis.",
  },
  error: {
    eyebrow: "Error",
    title: "Analysis Error",
    description:
      "The intake pipeline encountered an error. Review the message below and retry.",
  },
} as const;

export default function HomePage() {
  const flow = useIntakeFlow();
  const copy = PAGE_COPY[flow.phase];

  return (
    <AppShell phase={flow.phase}>
      <PageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        description={copy.description}
      />

      {flow.error && (
        <div className="mb-6">
          <ErrorBanner message={flow.error} onRetry={flow.retry} />
        </div>
      )}

      <PhaseTransition phaseKey={flow.phase}>
        {flow.phase === "idle" && (
          <IntakeInputView
            mode={flow.intakeMode}
            onModeChange={flow.setIntakeMode}
            transcript={flow.transcript}
            onTranscriptChange={flow.setTranscript}
            onRunAnalysis={flow.runAnalysis}
            onLoadSample={flow.loadSample}
            isLoadingSample={flow.isLoadingSample}
          />
        )}

        {flow.phase === "processing" && (
          <ProcessingView steps={flow.pipelineSteps} />
        )}

        {flow.phase === "review" && flow.result && (
          <ReviewDashboard
            result={flow.result}
            reviewerName={flow.reviewerName}
            onReviewerNameChange={flow.setReviewerName}
            onSubmitDecision={flow.submitDecision}
            onFlagForReview={flow.flagForReview}
            isSubmitting={flow.isSubmitting}
            flaggedMessage={flow.flaggedMessage}
          />
        )}

        {flow.phase === "completed" && flow.completedState && (
          <CompletedView
            state={flow.completedState}
            onStartNew={flow.reset}
            flaggedForReview={flow.flaggedForReview}
            lastEntryId={flow.lastRecordedEntryId}
          />
        )}
      </PhaseTransition>
    </AppShell>
  );
}
