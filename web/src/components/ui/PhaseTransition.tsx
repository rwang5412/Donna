"use client";

import type { ReactNode } from "react";

interface PhaseTransitionProps {
  phaseKey: string;
  children: ReactNode;
}

export function PhaseTransition({ phaseKey, children }: PhaseTransitionProps) {
  return (
    <div key={phaseKey} className="animate-fade-in">
      {children}
    </div>
  );
}
