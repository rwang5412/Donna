"use client";

import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import type { SampleFileName } from "@/types/intake";

interface UploadViewProps {
  transcript: string;
  onTranscriptChange: (value: string) => void;
  onRunAnalysis: () => void;
  onLoadSample: (filename: SampleFileName) => void;
  isLoadingSample?: boolean;
}

const SAMPLE_LINKS: {
  label: string;
  file: SampleFileName;
  hint: string;
  tone: "clear" | "blocked" | "review";
}[] = [
  {
    label: "clean_case.txt",
    file: "clean_case.txt",
    hint: "Strong PI · expected TAKE",
    tone: "clear",
  },
  {
    label: "conflict_case.txt",
    file: "conflict_case.txt",
    hint: "Hard conflict · expected PASS",
    tone: "blocked",
  },
  {
    label: "expired_case.txt",
    file: "expired_case.txt",
    hint: "Expired SOL · expected PASS",
    tone: "review",
  },
];

const toneBorder: Record<(typeof SAMPLE_LINKS)[number]["tone"], string> = {
  clear: "border-l-[3px] border-l-emerald-500",
  blocked: "border-l-[3px] border-l-red-500",
  review: "border-l-[3px] border-l-amber-500",
};

export function UploadView({
  transcript,
  onTranscriptChange,
  onRunAnalysis,
  onLoadSample,
  isLoadingSample = false,
}: UploadViewProps) {
  const canSubmit = transcript.trim().length > 0;
  const charCount = transcript.length;
  const lineCount = transcript ? transcript.split("\n").length : 0;

  return (
    <div className="panel overflow-hidden">
      <div className="panel-header flex items-center justify-between">
        <div>
          <h3 className="eyebrow">Transcript Input</h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            Paste or load a sample intake call
          </p>
        </div>
        {charCount > 0 && (
          <p className="text-xs tabular-nums text-zinc-400">
            {lineCount} lines · {charCount.toLocaleString()} chars
          </p>
        )}
      </div>
      <div className="p-5">
        <Textarea
          id="transcript"
          value={transcript}
          onChange={(e) => onTranscriptChange(e.target.value)}
          placeholder="Paste the intake call transcript here..."
          className="min-h-[360px] font-mono"
        />
        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow mb-2">Demo Samples</p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_LINKS.map((link) => (
                <button
                  key={link.file}
                  type="button"
                  disabled={isLoadingSample}
                  onClick={() => onLoadSample(link.file)}
                  className={`group inline-flex flex-col items-start border border-zinc-200 bg-white px-3 py-2 rounded-sm text-left hover:border-zinc-400 hover:bg-zinc-50 disabled:opacity-50 transition-colors ${toneBorder[link.tone]}`}
                >
                  <span className="text-xs font-medium text-zinc-800">
                    {link.label}
                  </span>
                  <span className="text-[10px] text-zinc-500 mt-0.5">
                    {link.hint}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <Button
            onClick={onRunAnalysis}
            disabled={!canSubmit || isLoadingSample}
            loading={isLoadingSample}
            className="w-full sm:w-auto gap-2 px-5 py-2.5"
          >
            Run Intake Analysis
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Button>
        </div>
      </div>
    </div>
  );
}
