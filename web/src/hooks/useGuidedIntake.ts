"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  createCallerMessage,
  createInitialGuidedIntakeState,
  createMessageId,
  createScreenerMessage,
  extractCallerName,
  followUpAcknowledgment,
  getStepDefinition,
  messagesToTranscript,
  stepProgress,
} from "@/lib/guided-intake/engine";
import { validateStepAnswer } from "@/lib/guided-intake/validation";
import type {
  ChatMessage,
  GuidedIntakeState,
  GuidedStepId,
} from "@/types/guided-intake";
import {
  GUIDED_STEP_ORDER,
  REQUIRED_STEPS_FOR_ANALYSIS,
} from "@/types/guided-intake";

function hasAnsweredRequiredSteps(messages: ChatMessage[]): boolean {
  const answeredSteps = new Set(
    messages
      .filter((m) => m.role === "caller" && m.stepId)
      .map((m) => m.stepId as GuidedStepId)
  );

  return REQUIRED_STEPS_FOR_ANALYSIS.every((step) => answeredSteps.has(step));
}

export function useGuidedIntake() {
  const [state, setState] = useState<GuidedIntakeState>(() =>
    createInitialGuidedIntakeState()
  );
  const [isTyping, setIsTyping] = useState(false);
  const sendingRef = useRef(false);

  const transcript = useMemo(
    () => messagesToTranscript(state.messages),
    [state.messages]
  );

  const canAnalyze = useMemo(
    () => hasAnsweredRequiredSteps(state.messages),
    [state.messages]
  );

  const progress = useMemo(
    () => stepProgress(state.currentStep),
    [state.currentStep]
  );

  const sendMessage = useCallback(async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sendingRef.current) {
      return;
    }

    sendingRef.current = true;
    setIsTyping(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 450));

      setState((prev) => {
        const validationError =
          prev.currentStep === "complete"
            ? null
            : validateStepAnswer(prev.currentStep, text);
        const isValidAnswer = validationError === null;

        const callerMessage: ChatMessage = {
          ...createCallerMessage(text),
        };

        if (isValidAnswer && prev.currentStep !== "complete") {
          callerMessage.stepId = prev.currentStep;
        }

        const callerName =
          prev.currentStep === "greeting" && isValidAnswer
            ? extractCallerName(text) ?? prev.callerName
            : prev.callerName;

        const nextMessages: ChatMessage[] = [...prev.messages, callerMessage];
        let nextStep: GuidedStepId = prev.currentStep;
        let isComplete = prev.isComplete;

        const followUp = followUpAcknowledgment(text);
        if (followUp) {
          nextMessages.push({
            id: createMessageId(),
            role: "screener",
            content: followUp,
            createdAt: new Date().toISOString(),
          });
        }

        if (validationError) {
          nextMessages.push({
            id: createMessageId(),
            role: "screener",
            content: validationError,
            createdAt: new Date().toISOString(),
          });
        }

        const currentStepDef = getStepDefinition(prev.currentStep);
        if (isValidAnswer && currentStepDef.next && !prev.isComplete) {
          nextStep = currentStepDef.next;
          if (nextStep === "complete") {
            isComplete = true;
          }
          nextMessages.push(createScreenerMessage(nextStep, callerName));
        } else if (prev.isComplete && isValidAnswer) {
          nextMessages.push({
            id: createMessageId(),
            role: "screener",
            content:
              "Thank you — I've added that to your intake file. You can continue sharing details or proceed to analysis.",
            createdAt: new Date().toISOString(),
          });
        }

        return {
          messages: nextMessages,
          currentStep: nextStep,
          callerName,
          isComplete,
        };
      });
    } finally {
      sendingRef.current = false;
      setIsTyping(false);
    }
  }, []);

  const reset = useCallback(() => {
    setState(createInitialGuidedIntakeState());
    sendingRef.current = false;
    setIsTyping(false);
  }, []);

  const currentStepIndex = GUIDED_STEP_ORDER.indexOf(state.currentStep);

  return {
    messages: state.messages,
    callerName: state.callerName,
    currentStep: state.currentStep,
    currentStepIndex,
    totalSteps: GUIDED_STEP_ORDER.length,
    isComplete: state.isComplete,
    isTyping,
    transcript,
    canAnalyze,
    progress,
    sendMessage,
    reset,
  };
}
