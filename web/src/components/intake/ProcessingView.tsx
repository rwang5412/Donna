"use client";

import { useEffect, useState } from "react";
import { StepIndicator } from "@/components/ui/StepIndicator";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { PipelineStep } from "@/types/ui";

interface ProcessingViewProps {
  steps: PipelineStep[];
}

function formatElapsed(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}

export function ProcessingView({ steps }: ProcessingViewProps) {
  const [elapsed, setElapsed] = useState(0);
  const completedCount = steps.filter((s) => s.status === "complete").length;
  const activeStep = steps.find((s) => s.status === "active");
  const progressPercent = Math.round(
    ((completedCount + (activeStep ? 0.5 : 0)) / steps.length) * 100
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsed((value) => value + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-8 max-w-4xl">
      <div className="panel overflow-hidden">
        <div className="panel-header">
          <h3 className="eyebrow">LangGraph Pipeline</h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            {activeStep
              ? `Running: ${activeStep.label}`
              : "Initializing pipeline nodes"}
          </p>
        </div>
        <div className="p-6 lg:p-8">
          <StepIndicator steps={steps} />
        </div>
      </div>

      <aside className="space-y-4">
        <div className="panel p-5">
          <p className="eyebrow mb-3">Progress</p>
          <p className="text-3xl font-semibold tabular-nums text-zinc-900">
            {progressPercent}%
          </p>
          <ProgressBar value={progressPercent} className="mt-3" />
          <p className="mt-3 text-xs text-zinc-500 leading-relaxed">
            {completedCount} of {steps.length} nodes complete · Running for{" "}
            {formatElapsed(elapsed)}
          </p>
        </div>
        <div className="border border-zinc-200 bg-white p-5 rounded-sm">
          <p className="eyebrow mb-2">Audit Note</p>
          <p className="text-xs text-zinc-600 leading-relaxed">
            The LLM extracts facts and writes rationale. Conflict checks, SOL
            deadlines, and expected value are computed deterministically from
            firm rules and historical matters.
          </p>
        </div>
      </aside>
    </div>
  );
}
