import { Check } from "lucide-react";
import type { PipelineStep } from "@/types/ui";

interface StepIndicatorProps {
  steps: PipelineStep[];
}

export function StepIndicator({ steps }: StepIndicatorProps) {
  return (
    <ol className="space-y-0">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        const isActive = step.status === "active";
        const isComplete = step.status === "complete";

        return (
          <li key={step.id} className="relative flex gap-4">
            {!isLast && (
              <span
                className={`absolute left-[15px] top-8 h-[calc(100%-1rem)] w-px ${
                  isComplete ? "bg-zinc-400" : "bg-zinc-200"
                }`}
                aria-hidden="true"
              />
            )}
            <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center">
              {isComplete ? (
                <span className="flex h-8 w-8 items-center justify-center rounded-sm border border-zinc-400 bg-zinc-100">
                  <Check className="h-4 w-4 text-zinc-700" strokeWidth={2.5} />
                </span>
              ) : isActive ? (
                <span className="flex h-8 w-8 items-center justify-center rounded-sm border-2 border-zinc-900 bg-zinc-900 text-white text-xs font-semibold animate-pulse-ring motion-reduce:animate-none">
                  {index + 1}
                </span>
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-sm border border-zinc-200 bg-white text-xs font-medium text-zinc-400">
                  {index + 1}
                </span>
              )}
            </div>
            <div
              className={`pb-8 flex-1 ${isActive ? "border-l-2 border-zinc-900 pl-4 -ml-[2px]" : "pl-2"}`}
            >
              <p
                className={`text-sm ${
                  isActive
                    ? "font-semibold text-zinc-900"
                    : isComplete
                      ? "font-medium text-zinc-700"
                      : "font-medium text-zinc-400"
                }`}
              >
                {step.label}
              </p>
              {isActive && (
                <p className="mt-1.5 text-sm text-zinc-500 leading-relaxed">
                  {step.description}
                </p>
              )}
              {isComplete && (
                <p className="mt-1 text-xs text-zinc-400">Complete</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
