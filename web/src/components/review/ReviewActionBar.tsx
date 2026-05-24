"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  formatRecommendation,
  recommendationSemanticStatus,
} from "@/lib/format";
import type { HumanDecision, Recommendation } from "@/types/intake";

interface ReviewActionBarProps {
  reviewerName: string;
  onReviewerNameChange: (name: string) => void;
  onSubmitDecision: (decision: HumanDecision) => void;
  onFlagForReview: () => void;
  aiRecommendation: Recommendation | null;
  disabled?: boolean;
  isSubmitting?: boolean;
}

export function ReviewActionBar({
  reviewerName,
  onReviewerNameChange,
  onSubmitDecision,
  onFlagForReview,
  aiRecommendation,
  disabled = false,
  isSubmitting = false,
}: ReviewActionBarProps) {
  const [pendingOverride, setPendingOverride] = useState<HumanDecision | null>(
    null
  );
  const [loadingAction, setLoadingAction] = useState<HumanDecision | null>(
    null
  );
  const isReviewerValid = reviewerName.trim().length > 0;
  const aiStatus = recommendationSemanticStatus(aiRecommendation);

  useEffect(() => {
    if (!isSubmitting) {
      setPendingOverride(null);
      setLoadingAction(null);
    }
  }, [isSubmitting]);

  const isOverride = (decision: HumanDecision) =>
    aiRecommendation !== null && decision !== aiRecommendation;

  const handleDecision = (decision: HumanDecision) => {
    if (isOverride(decision)) {
      setPendingOverride(decision);
      return;
    }
    setLoadingAction(decision);
    onSubmitDecision(decision);
  };

  const confirmOverride = () => {
    if (pendingOverride) {
      setLoadingAction(pendingOverride);
      onSubmitDecision(pendingOverride);
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 border-t border-zinc-200 bg-white/95 backdrop-blur-sm z-10">
      <div className="h-0.5 w-full bg-gradient-to-r from-zinc-900 via-zinc-400 to-zinc-200" />
      <div className="mx-auto max-w-7xl px-6 py-4">
        {pendingOverride && (
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border border-amber-200 bg-amber-50 px-4 py-3 rounded-sm">
            <p className="text-sm text-amber-900">
              This differs from the AI recommendation (
              <span className="font-semibold">
                {formatRecommendation(aiRecommendation)}
              </span>
              ). Confirm override to{" "}
              <span className="font-semibold">
                {formatRecommendation(pendingOverride)}
              </span>
              ?
            </p>
            <div className="flex gap-2 shrink-0">
              <Button
                variant="secondary"
                onClick={() => setPendingOverride(null)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                variant="warning"
                onClick={confirmOverride}
                loading={isSubmitting && pendingOverride !== null}
              >
                Confirm Override
              </Button>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 max-w-sm space-y-3">
            <div className="flex items-center gap-2">
              <span className="eyebrow">AI recommends</span>
              <StatusBadge
                label={formatRecommendation(aiRecommendation)}
                status={aiStatus}
              />
            </div>
            <div>
              <label htmlFor="reviewer-name" className="block eyebrow mb-1.5">
                Reviewer Name
              </label>
              <Input
                id="reviewer-name"
                type="text"
                value={reviewerName}
                onChange={(e) => onReviewerNameChange(e.target.value)}
                placeholder="Enter attorney name"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <Button
              variant="danger"
              disabled={disabled || !isReviewerValid || isSubmitting}
              loading={isSubmitting && loadingAction === "pass"}
              onClick={() => handleDecision("pass")}
            >
              Override &amp; Pass
            </Button>
            <Button
              variant="warning"
              disabled={disabled || !isReviewerValid || isSubmitting}
              onClick={onFlagForReview}
            >
              Flag for Review
            </Button>
            <Button
              variant="success"
              disabled={disabled || !isReviewerValid || isSubmitting}
              loading={isSubmitting && loadingAction === "take"}
              onClick={() => handleDecision("take")}
            >
              Approve &amp; Take
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
