"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getDecisionLog,
  recordDecisionFromState,
} from "@/lib/decision-log/storage";
import type { IntakeStartResponse } from "@/types/intake";
import type { DecisionLogEntry, DecisionOutcome } from "@/types/decision-log";

export function useDecisionLog() {
  const [entries, setEntries] = useState<DecisionLogEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(() => {
    setEntries(getDecisionLog());
    setLoaded(true);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const recordDecision = useCallback(
    (
      response: IntakeStartResponse,
      outcome: DecisionOutcome,
      patch?: Partial<DecisionLogEntry>
    ) => {
      const updated = recordDecisionFromState(response, outcome, patch);
      setEntries(updated);
      return updated;
    },
    []
  );

  return {
    entries,
    loaded,
    refresh,
    recordDecision,
  };
}
