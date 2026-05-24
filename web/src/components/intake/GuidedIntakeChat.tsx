"use client";

import { ArrowRight, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { TypingIndicator } from "@/components/ui/TypingIndicator";
import { ChatMessageBubble } from "@/components/intake/ChatMessageBubble";
import { GUIDED_STEP_ORDER } from "@/types/guided-intake";
import type { useGuidedIntake } from "@/hooks/useGuidedIntake";

type GuidedIntakeChatProps = Pick<
  ReturnType<typeof useGuidedIntake>,
  | "messages"
  | "currentStep"
  | "currentStepIndex"
  | "totalSteps"
  | "isTyping"
  | "canAnalyze"
  | "progress"
  | "sendMessage"
  | "reset"
> & {
  onRunAnalysis: () => void;
};

const STEP_LABELS: Record<string, string> = {
  greeting: "Contact",
  incident: "Incident",
  timing_location: "When & Where",
  parties: "Parties",
  injuries_damages: "Damages",
  prior_counsel: "Prior Counsel",
  additional: "Additional",
  complete: "Complete",
};

export function GuidedIntakeChat({
  messages,
  currentStep,
  currentStepIndex,
  totalSteps,
  isTyping,
  canAnalyze,
  progress,
  sendMessage,
  reset,
  onRunAnalysis,
}: GuidedIntakeChatProps) {
  const [input, setInput] = useState("");
  const [showRestartConfirm, setShowRestartConfirm] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!input.trim() || isTyping) {
      return;
    }
    const text = input;
    setInput("");
    await sendMessage(text);
  };

  const handleRestart = () => {
    if (!showRestartConfirm) {
      setShowRestartConfirm(true);
      return;
    }
    reset();
    setShowRestartConfirm(false);
  };

  return (
    <div className="panel overflow-hidden flex flex-col min-h-[520px] lg:min-h-[560px]">
      <div className="panel-header">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="eyebrow">Guided Intake</h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              Step {Math.min(currentStepIndex + 1, totalSteps)} of {totalSteps}
              {currentStep !== "complete" && (
                <span> · {STEP_LABELS[currentStep] ?? currentStep}</span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5">
              {GUIDED_STEP_ORDER.slice(0, -1).map((step, index) => (
                <span
                  key={step}
                  className={`h-1.5 w-6 rounded-sm ${
                    index < currentStepIndex
                      ? "bg-zinc-800"
                      : index === currentStepIndex
                        ? "bg-zinc-500"
                        : "bg-zinc-200"
                  }`}
                />
              ))}
            </div>
            {showRestartConfirm ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-600">Restart intake?</span>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="text-xs font-medium text-red-700 hover:text-red-900"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setShowRestartConfirm(false)}
                  className="text-xs text-zinc-500 hover:text-zinc-800"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleRestart}
                className="text-xs text-zinc-500 underline underline-offset-2 hover:text-zinc-800"
              >
                Restart
              </button>
            )}
          </div>
        </div>
        <ProgressBar value={progress} className="mt-3" />
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4 bg-zinc-50/50 min-h-[280px] max-h-[min(420px,50vh)] lg:max-h-[min(520px,55vh)]">
        {messages.length === 0 && (
          <div className="flex h-full min-h-[200px] items-center justify-center text-center px-6">
            <div>
              <p className="text-sm font-medium text-zinc-700">
                Start by answering the intake questions
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Donna will guide you through each required topic before analysis.
              </p>
            </div>
          </div>
        )}
        {messages.map((message) => (
          <ChatMessageBubble key={message.id} message={message} />
        ))}
        {isTyping && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-zinc-200 bg-white p-4">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isTyping ? "Please wait…" : "Type your response…"}
            disabled={isTyping}
            className="flex-1"
          />
          <Button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="shrink-0 px-3"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" strokeWidth={2} />
          </Button>
        </form>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-zinc-500">
            {canAnalyze
              ? "Required intake topics covered. You may keep chatting or run analysis."
              : "Answer each question to build your intake file."}
          </p>
          <Button
            onClick={onRunAnalysis}
            disabled={!canAnalyze || isTyping}
            className="w-full sm:w-auto gap-2"
          >
            Run Intake Analysis
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Button>
        </div>
      </div>
    </div>
  );
}
