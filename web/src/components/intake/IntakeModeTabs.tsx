"use client";

import type { IntakeInputMode } from "@/types/guided-intake";

interface IntakeModeTabsProps {
  mode: IntakeInputMode;
  onModeChange: (mode: IntakeInputMode) => void;
}

const MODES: { id: IntakeInputMode; label: string; description: string }[] = [
  {
    id: "guided",
    label: "Guided Intake",
    description: "Chat through intake questions",
  },
  {
    id: "paste",
    label: "Paste Transcript",
    description: "Paste a completed call transcript",
  },
];

export function IntakeModeTabs({ mode, onModeChange }: IntakeModeTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Intake input mode"
      className="inline-flex w-full sm:w-auto gap-1 border border-zinc-200 bg-zinc-50 p-1 rounded-sm mb-6"
    >
      {MODES.map((item) => {
        const isActive = mode === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onModeChange(item.id)}
            className={`flex-1 sm:flex-none text-left px-4 py-2.5 rounded-sm transition-colors ${
              isActive
                ? "bg-white text-zinc-900 border border-zinc-200 shadow-sm"
                : "text-zinc-600 hover:text-zinc-900 hover:bg-white/60"
            }`}
          >
            <p className="text-sm font-medium">{item.label}</p>
            <p
              className={`mt-0.5 text-xs hidden sm:block ${
                isActive ? "text-zinc-500" : "text-zinc-400"
              }`}
            >
              {item.description}
            </p>
          </button>
        );
      })}
    </div>
  );
}
