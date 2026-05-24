import {
  formatCurrency,
  formatRecommendation,
  recommendationSemanticStatus,
  semanticAccentClass,
} from "@/lib/format";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { Recommendation } from "@/types/intake";

interface RecommendationHeaderProps {
  recommendation: Recommendation | null;
  expectedValue: number | null;
}

export function RecommendationHeader({
  recommendation,
  expectedValue,
}: RecommendationHeaderProps) {
  const label = formatRecommendation(recommendation);
  const status = recommendationSemanticStatus(recommendation);

  return (
    <section className="panel overflow-hidden animate-stagger-in">
      <div className="relative bg-zinc-900 text-white px-5 py-6 lg:px-6 lg:py-7">
        <div
          className={`absolute inset-y-0 left-0 w-1 ${semanticAccentClass(status)}`}
        />
        <div className="flex flex-wrap items-end justify-between gap-6 pl-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              Primary Recommendation
            </p>
            <div className="mt-3">
              <StatusBadge label={label} status={status} size="lg" />
            </div>
          </div>
          <div className="text-left lg:text-right">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              Expected Value
            </p>
            <p className="mt-2 font-serif text-3xl lg:text-4xl font-semibold tabular-nums">
              {formatCurrency(expectedValue)}
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Deterministic net-to-firm estimate
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
