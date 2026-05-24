"use client";

import { AlertBanner } from "@/components/ui/AlertBanner";
import { CollapsibleSection } from "@/components/ui/CollapsibleSection";
import { CaseDetailsGrid } from "@/components/review/CaseDetailsGrid";
import { ComparablesTable } from "@/components/review/ComparablesTable";
import { EVBreakdownPanel } from "@/components/review/EVBreakdownPanel";
import { LegalGatesSection } from "@/components/review/LegalGatesSection";
import { RecommendationHeader } from "@/components/review/RecommendationHeader";
import { ReviewActionBar } from "@/components/review/ReviewActionBar";
import { TranscriptPanel } from "@/components/review/TranscriptPanel";
import type { HumanDecision, IntakeStartResponse } from "@/types/intake";

interface ReviewDashboardProps {
  result: IntakeStartResponse;
  reviewerName: string;
  onReviewerNameChange: (name: string) => void;
  onSubmitDecision: (decision: HumanDecision) => void;
  onFlagForReview: () => void;
  isSubmitting?: boolean;
  flaggedMessage?: string | null;
}

export function ReviewDashboard({
  result,
  reviewerName,
  onReviewerNameChange,
  onSubmitDecision,
  onFlagForReview,
  isSubmitting = false,
  flaggedMessage,
}: ReviewDashboardProps) {
  const { state } = result;

  return (
    <>
      {flaggedMessage && (
        <div className="mb-6">
          <AlertBanner variant="warning" title="Flagged" message={flaggedMessage} />
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 min-h-[calc(100vh-14rem)] pb-32">
        <TranscriptPanel transcript={state.transcript} />
        <div className="space-y-5 overflow-y-auto max-h-[calc(100vh-14rem)] pr-1">
          <RecommendationHeader
            recommendation={state.recommendation}
            expectedValue={state.expected_value}
          />
          <LegalGatesSection
            solStatus={state.sol_status}
            solDaysRemaining={state.sol_days_remaining}
            solDeadline={state.sol_deadline}
            conflictHit={state.conflict_hit}
            conflictMatch={state.conflict_match}
          />
          <CollapsibleSection
            title="Case Details"
            subtitle="Extracted from transcript"
            defaultOpen
          >
            <CaseDetailsGrid state={state} embedded />
          </CollapsibleSection>
          <CollapsibleSection
            title="Top Comparables"
            subtitle="Retrieved from historical matter store"
            defaultOpen={false}
          >
            <ComparablesTable comparables={state.comparables} embedded />
          </CollapsibleSection>
          <CollapsibleSection
            title="EV Breakdown"
            subtitle="Auditable calculation components"
            defaultOpen={false}
          >
            <EVBreakdownPanel
              breakdown={state.ev_breakdown}
              rationale={state.rationale}
              risks={state.risks}
              embedded
            />
          </CollapsibleSection>
        </div>
      </div>
      <ReviewActionBar
        reviewerName={reviewerName}
        onReviewerNameChange={onReviewerNameChange}
        onSubmitDecision={onSubmitDecision}
        onFlagForReview={onFlagForReview}
        aiRecommendation={state.recommendation}
        disabled={isSubmitting}
        isSubmitting={isSubmitting}
      />
    </>
  );
}
