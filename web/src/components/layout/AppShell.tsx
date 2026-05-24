"use client";

import { Scale } from "lucide-react";
import { AppNav } from "@/components/layout/AppNav";
import { PhaseStepper } from "@/components/layout/PhaseStepper";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useDecisionLogContext } from "@/components/providers/DecisionLogProvider";
import type { IntakePhase } from "@/types/ui";

interface AppShellProps {
  children: React.ReactNode;
  phase?: IntakePhase;
  showStepper?: boolean;
}

const STEPS: IntakePhase[] = ["idle", "processing", "review", "completed"];

function phaseProgress(phase: IntakePhase): number {
  if (phase === "error") return 0;
  const index = STEPS.indexOf(phase);
  if (index < 0) return 0;
  return ((index + 1) / STEPS.length) * 100;
}

export function AppShell({
  children,
  phase = "idle",
  showStepper = true,
}: AppShellProps) {
  const { entries } = useDecisionLogContext();
  const progress = phaseProgress(phase);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-zinc-200 bg-white/90 backdrop-blur-sm sticky top-0 z-20">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-zinc-200 bg-zinc-50 rounded-sm">
                <Scale className="h-5 w-5 text-zinc-700" strokeWidth={1.75} />
              </div>
              <div className="min-w-0 hidden sm:block">
                <h1 className="font-serif text-xl font-semibold tracking-tight text-zinc-900">
                  Donna
                </h1>
                <p className="text-xs text-zinc-500 truncate">
                  Responsible AI intake · auditable legal workflow
                </p>
              </div>
            </div>
            <AppNav decisionCount={entries.length} />
          </div>

          {showStepper && (
            <div className="mt-4 hidden md:block">
              <PhaseStepper currentPhase={phase} />
            </div>
          )}

          {showStepper && (
            <div className="mt-3 md:hidden">
              <ProgressBar value={progress} size="sm" />
            </div>
          )}
        </div>
      </header>
      <main className="flex-1 mx-auto w-full max-w-7xl px-6 py-8 lg:py-10">
        {children}
      </main>
    </div>
  );
}
