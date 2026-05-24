"use client";

import { FileText, MessageSquare, ShieldCheck, Sparkles } from "lucide-react";
import { GuidedIntakeChat } from "@/components/intake/GuidedIntakeChat";
import { IntakeModeTabs } from "@/components/intake/IntakeModeTabs";
import { UploadView } from "@/components/intake/UploadView";
import { useGuidedIntake } from "@/hooks/useGuidedIntake";
import type { IntakeInputMode } from "@/types/guided-intake";
import type { SampleFileName } from "@/types/intake";

interface IntakeInputViewProps {
  mode: IntakeInputMode;
  onModeChange: (mode: IntakeInputMode) => void;
  transcript: string;
  onTranscriptChange: (value: string) => void;
  onRunAnalysis: (transcriptOverride?: string) => void;
  onLoadSample: (filename: SampleFileName) => void;
  isLoadingSample?: boolean;
}

const SIDEBAR_POINTS = [
  {
    icon: MessageSquare,
    title: "Guided conversation",
    text: "Prospective clients answer structured intake questions in a natural back-and-forth chat.",
  },
  {
    icon: FileText,
    title: "Transcript compilation",
    text: "Responses are compiled into a standard intake transcript for the screening pipeline.",
  },
  {
    icon: ShieldCheck,
    title: "Same deterministic gates",
    text: "Conflict checks, SOL math, and EV scoring run identically regardless of input mode.",
  },
  {
    icon: Sparkles,
    title: "Attorney review",
    text: "Human reviewers see both the compiled transcript and structured output.",
  },
];

export function IntakeInputView({
  mode,
  onModeChange,
  transcript,
  onTranscriptChange,
  onRunAnalysis,
  onLoadSample,
  isLoadingSample = false,
}: IntakeInputViewProps) {
  const guided = useGuidedIntake();

  const handleModeChange = (nextMode: IntakeInputMode) => {
    onModeChange(nextMode);
  };

  const handleGuidedAnalysis = () => {
    onRunAnalysis(guided.transcript);
  };

  return (
    <div>
      <IntakeModeTabs mode={mode} onModeChange={handleModeChange} />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8">
        <div>
          {mode === "guided" ? (
            <GuidedIntakeChat
              messages={guided.messages}
              currentStep={guided.currentStep}
              currentStepIndex={guided.currentStepIndex}
              totalSteps={guided.totalSteps}
              isTyping={guided.isTyping}
              canAnalyze={guided.canAnalyze}
              progress={guided.progress}
              sendMessage={guided.sendMessage}
              reset={guided.reset}
              onRunAnalysis={handleGuidedAnalysis}
            />
          ) : (
            <UploadView
              transcript={transcript}
              onTranscriptChange={onTranscriptChange}
              onRunAnalysis={() => onRunAnalysis()}
              onLoadSample={onLoadSample}
              isLoadingSample={isLoadingSample}
            />
          )}
        </div>

        <aside className="space-y-4">
          <div className="panel p-5">
            <h3 className="eyebrow mb-4">
              {mode === "guided" ? "Guided Intake" : "Transcript Mode"}
            </h3>
            <ul className="space-y-4">
              {SIDEBAR_POINTS.map((point) => (
                <li key={point.title} className="flex gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-zinc-200 bg-zinc-50 rounded-sm">
                    <point.icon
                      className="h-4 w-4 text-zinc-600"
                      strokeWidth={1.75}
                    />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-zinc-900">
                      {point.title}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500 leading-relaxed">
                      {point.text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          {mode === "guided" && (
            <div className="border border-zinc-200 bg-zinc-900 text-zinc-100 p-5 rounded-sm">
              <p className="eyebrow text-zinc-400 mb-2">Tip</p>
              <p className="text-sm leading-relaxed text-zinc-300">
                You can keep chatting after the required questions — add witnesses,
                insurer contact, or anything else before running analysis.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
