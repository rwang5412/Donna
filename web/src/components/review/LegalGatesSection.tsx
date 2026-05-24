import {
  conflictSemanticStatus,
  formatConflict,
  formatSOL,
  solSemanticStatus,
} from "@/lib/format";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SectionCard } from "@/components/ui/SectionCard";
import type { SOLStatus } from "@/types/intake";

interface LegalGatesSectionProps {
  solStatus: SOLStatus | null;
  solDaysRemaining: number | null;
  solDeadline: string | null;
  conflictHit: boolean | null;
  conflictMatch: string | null;
}

export function LegalGatesSection({
  solStatus,
  solDaysRemaining,
  solDeadline,
  conflictHit,
  conflictMatch,
}: LegalGatesSectionProps) {
  const solLabel = formatSOL(solStatus, solDaysRemaining);
  const conflictLabel = formatConflict(conflictHit, conflictMatch);

  return (
    <SectionCard
      title="Legal Gates"
      subtitle="Deterministic pre-screen checks"
      accent
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 -mt-1">
        <div className="border border-zinc-100 bg-zinc-50/80 rounded-sm p-4">
          <p className="eyebrow mb-3">Statute of Limitations</p>
          <StatusBadge
            label={solLabel}
            status={solSemanticStatus(solStatus)}
          />
          {solDeadline && (
            <p className="mt-3 text-xs text-zinc-500">
              Filing deadline:{" "}
              <span className="font-medium text-zinc-700">{solDeadline}</span>
            </p>
          )}
        </div>
        <div className="border border-zinc-100 bg-zinc-50/80 rounded-sm p-4">
          <p className="eyebrow mb-3">Conflict Check</p>
          <StatusBadge
            label={conflictLabel}
            status={conflictSemanticStatus(conflictHit)}
          />
        </div>
      </div>
    </SectionCard>
  );
}
