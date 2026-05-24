"use client";

import {
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { useDecisionLog } from "@/hooks/useDecisionLog";
import type { IntakeStartResponse } from "@/types/intake";
import type { DecisionLogEntry, DecisionOutcome } from "@/types/decision-log";

interface DecisionLogContextValue {
  entries: DecisionLogEntry[];
  loaded: boolean;
  refresh: () => void;
  recordDecision: (
    response: IntakeStartResponse,
    outcome: DecisionOutcome,
    patch?: Partial<DecisionLogEntry>
  ) => DecisionLogEntry[];
}

const DecisionLogContext = createContext<DecisionLogContextValue | null>(null);

export function DecisionLogProvider({ children }: { children: ReactNode }) {
  const value = useDecisionLog();
  return (
    <DecisionLogContext.Provider value={value}>
      {children}
    </DecisionLogContext.Provider>
  );
}

export function useDecisionLogContext(): DecisionLogContextValue {
  const context = useContext(DecisionLogContext);
  if (!context) {
    throw new Error("useDecisionLogContext must be used within DecisionLogProvider");
  }
  return context;
}
