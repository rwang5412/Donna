import Link from "next/link";
import { ArrowRight, CheckCircle2, Flag, List, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  formatRecommendation,
  recommendationSemanticStatus,
} from "@/lib/format";
import type { CaseState, Recommendation } from "@/types/intake";

interface CompletedViewProps {
  state: CaseState;
  onStartNew: () => void;
  flaggedForReview?: boolean;
  lastEntryId?: string | null;
}

function ActionButtons({
  onStartNew,
  lastEntryId,
}: {
  onStartNew: () => void;
  lastEntryId?: string | null;
}) {
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      <Button onClick={onStartNew} className="gap-2">
        <RotateCcw className="h-4 w-4" />
        Start New Intake
      </Button>
      <Link href={lastEntryId ? `/decisions#${lastEntryId}` : "/decisions"}>
        <Button variant="secondary" className="gap-2">
          <List className="h-4 w-4" />
          View in Decision Log
        </Button>
      </Link>
    </div>
  );
}

function DecisionComparison({
  aiRecommendation,
  humanDecision,
  humanOverride,
}: {
  aiRecommendation: Recommendation | null;
  humanDecision: CaseState["human_decision"];
  humanOverride: boolean;
}) {
  if (!humanDecision) {
    return null;
  }

  return (
    <div className="mt-5 border border-zinc-200 bg-zinc-50/80 rounded-sm p-4">
      <p className="eyebrow mb-3">Decision Summary</p>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-zinc-600">AI</span>
        <StatusBadge
          label={formatRecommendation(aiRecommendation)}
          status={recommendationSemanticStatus(aiRecommendation)}
        />
        <ArrowRight className="h-4 w-4 text-zinc-400" />
        <span className="text-zinc-600">Attorney</span>
        <StatusBadge
          label={formatRecommendation(humanDecision)}
          status={recommendationSemanticStatus(humanDecision)}
        />
        {humanOverride && (
          <span className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-sm">
            Override
          </span>
        )}
      </div>
    </div>
  );
}

export function CompletedView({
  state,
  onStartNew,
  flaggedForReview = false,
  lastEntryId,
}: CompletedViewProps) {
  if (flaggedForReview) {
    return (
      <div className="max-w-xl panel overflow-hidden animate-fade-in">
        <div className="panel-header border-l-[3px] border-l-amber-500">
          <div className="flex items-center gap-3">
            <Flag
              className="h-5 w-5 text-amber-700 animate-check-draw"
              strokeWidth={1.75}
            />
            <div>
              <h3 className="text-base font-semibold text-zinc-900">
                Flagged for Internal Review
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Recorded in decision log · no take/pass decision
              </p>
            </div>
          </div>
        </div>
        <div className="p-6">
          <p className="text-sm text-zinc-600 leading-relaxed">
            Case marked for further review by{" "}
            <span className="font-medium text-zinc-900">
              {state.reviewer ?? "reviewer"}
            </span>
            .
          </p>
          {state.reviewer_notes && (
            <p className="mt-4 text-sm text-zinc-700 border-t border-zinc-100 pt-4">
              {state.reviewer_notes}
            </p>
          )}
          <ActionButtons onStartNew={onStartNew} lastEntryId={lastEntryId} />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl panel overflow-hidden animate-fade-in">
      <div className="panel-header border-l-[3px] border-l-emerald-600">
        <div className="flex items-center gap-3">
          <CheckCircle2
            className="h-5 w-5 text-emerald-700 animate-check-draw"
            strokeWidth={1.75}
          />
          <div>
            <h3 className="text-base font-semibold text-zinc-900">
              Decision Recorded
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Added to audit trail · human-in-the-loop complete
            </p>
          </div>
        </div>
      </div>
      <div className="p-6">
        <DecisionComparison
          aiRecommendation={state.recommendation}
          humanDecision={state.human_decision}
          humanOverride={state.human_override}
        />
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5">
          <div>
            <dt className="eyebrow">Final Decision</dt>
            <dd className="mt-1.5 text-lg font-semibold text-zinc-900">
              {formatRecommendation(state.human_decision)}
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Reviewer</dt>
            <dd className="mt-1.5 text-sm text-zinc-900">
              {state.reviewer ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="eyebrow">Override</dt>
            <dd className="mt-1.5 text-sm text-zinc-900">
              {state.human_override
                ? "Yes — attorney overrode AI recommendation"
                : "No"}
            </dd>
          </div>
          {state.matter_ref && (
            <div>
              <dt className="eyebrow">Matter Reference</dt>
              <dd className="mt-1.5 text-sm font-mono text-zinc-900">
                {state.matter_ref}
              </dd>
            </div>
          )}
        </dl>
        <ActionButtons onStartNew={onStartNew} lastEntryId={lastEntryId} />
      </div>
    </div>
  );
}
