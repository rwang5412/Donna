import type { IntakePhase } from "@/types/ui";

interface PhaseStepperProps {
  currentPhase: IntakePhase;
}

const STEPS: { id: IntakePhase; label: string }[] = [
  { id: "idle", label: "Intake" },
  { id: "processing", label: "Pipeline" },
  { id: "review", label: "Review" },
  { id: "completed", label: "Decision" },
];

function phaseIndex(phase: IntakePhase): number {
  if (phase === "error") return 0;
  const idx = STEPS.findIndex((s) => s.id === phase);
  return idx >= 0 ? idx : 0;
}

export function PhaseStepper({ currentPhase }: PhaseStepperProps) {
  const currentIndex = phaseIndex(currentPhase);
  const isError = currentPhase === "error";

  return (
    <nav aria-label="Workflow progress" className="flex items-center gap-1">
      {STEPS.map((step, index) => {
        const isComplete = index < currentIndex;
        const isCurrent = index === currentIndex && !isError;
        const isUpcoming = index > currentIndex;

        return (
          <div key={step.id} className="flex items-center gap-1">
            {index > 0 && (
              <span
                className={`h-px w-6 ${isComplete ? "bg-zinc-400" : "bg-zinc-200"}`}
                aria-hidden="true"
              />
            )}
            <span
              aria-current={isCurrent ? "step" : undefined}
              className={`inline-flex items-center gap-2 px-2.5 py-1 text-xs font-medium rounded-sm border ${
                isCurrent
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : isComplete
                    ? "border-zinc-300 bg-white text-zinc-700"
                    : isUpcoming
                      ? "border-transparent bg-transparent text-zinc-400"
                      : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              <span
                className={`flex h-4 w-4 items-center justify-center text-[10px] font-semibold rounded-sm ${
                  isCurrent
                    ? "bg-white text-zinc-900"
                    : isComplete
                      ? "bg-zinc-200 text-zinc-600"
                      : "bg-zinc-100 text-zinc-400"
                }`}
              >
                {index + 1}
              </span>
              {step.label}
            </span>
          </div>
        );
      })}
    </nav>
  );
}
