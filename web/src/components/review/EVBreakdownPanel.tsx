import { formatCurrency, formatPercent } from "@/lib/format";
import { KeyValueGrid } from "@/components/ui/KeyValueGrid";
import { SectionCard } from "@/components/ui/SectionCard";
import type { EVBreakdown } from "@/types/intake";

interface EVBreakdownPanelProps {
  breakdown: EVBreakdown | null;
  rationale: string | null;
  risks: string[] | null;
  embedded?: boolean;
}

export function EVBreakdownPanel({
  breakdown,
  rationale,
  risks,
  embedded = false,
}: EVBreakdownPanelProps) {
  const items = breakdown
    ? [
        { label: "P(Win)", value: formatPercent(breakdown.p_win) },
        {
          label: "E[Recovery | Won]",
          value: formatCurrency(breakdown.e_recovery),
        },
        {
          label: "E[Cost to Service]",
          value: formatCurrency(breakdown.e_cost_to_service),
        },
        {
          label: "Contingency Rate",
          value: formatPercent(breakdown.contingency_rate),
        },
        {
          label: "Comparables Used",
          value: `${breakdown.n_comparables} (${breakdown.n_wins} wins)`,
        },
      ]
    : [];

  const content = (
    <div className="space-y-5 -mt-1">
      {breakdown ? (
        <KeyValueGrid items={items} columns={2} />
      ) : (
        <p className="text-sm text-zinc-500">
          EV not computed — legal gate halted the pipeline.
        </p>
      )}
      {rationale && (
        <div className="border-t border-zinc-100 pt-5">
          <p className="eyebrow mb-2">Rationale</p>
          <p className="text-sm text-zinc-700 leading-relaxed">{rationale}</p>
        </div>
      )}
      {risks && risks.length > 0 && (
        <div className="border-t border-zinc-100 pt-5">
          <p className="eyebrow mb-3">Identified Risks</p>
          <ul className="space-y-2">
            {risks.map((risk) => (
              <li
                key={risk}
                className="flex gap-2 text-sm text-zinc-700 leading-relaxed"
              >
                <span className="text-zinc-400 shrink-0">—</span>
                {risk}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <SectionCard
      title="EV Breakdown"
      subtitle="Auditable calculation components"
    >
      {content}
    </SectionCard>
  );
}
