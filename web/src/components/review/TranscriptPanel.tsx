"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

interface TranscriptPanelProps {
  transcript: string;
}

function highlightLine(line: string): { prefix: string; rest: string } | null {
  const match = line.match(/^((?:SCREENER|INTAKE|CLIENT|CALLER|ATTORNEY):)\s*(.*)$/i);
  if (!match) {
    return null;
  }
  return { prefix: match[1], rest: match[2] };
}

export function TranscriptPanel({ transcript }: TranscriptPanelProps) {
  const lines = transcript.split("\n");
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(transcript);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="panel overflow-hidden flex flex-col h-full min-h-0 lg:sticky lg:top-24 animate-stagger-in">
      <div className="panel-header flex items-center justify-between">
        <div>
          <h3 className="eyebrow">Source Transcript</h3>
          <p className="mt-0.5 text-xs text-zinc-500">Original intake call</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs tabular-nums text-zinc-400">
            {lines.length} lines
          </span>
          <Button
            variant="secondary"
            onClick={handleCopy}
            className="px-2 py-1 text-xs gap-1.5"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto min-h-[400px] max-h-[calc(100vh-16rem)]">
        <div className="flex">
          <div className="shrink-0 border-r border-zinc-100 bg-zinc-50/80 px-3 py-4 select-none">
            {lines.map((_, index) => (
              <div
                key={index}
                className="font-mono text-[10px] leading-[1.625rem] text-zinc-400 text-right tabular-nums"
              >
                {index + 1}
              </div>
            ))}
          </div>
          <pre className="flex-1 whitespace-pre-wrap font-mono text-sm text-zinc-800 leading-[1.625rem] px-4 py-4">
            {lines.map((line, index) => {
              const highlighted = highlightLine(line);
              if (!highlighted) {
                return (
                  <span key={index}>
                    {line}
                    {index < lines.length - 1 ? "\n" : ""}
                  </span>
                );
              }
              const speakerClass =
                highlighted.prefix.toLowerCase().startsWith("client") ||
                highlighted.prefix.toLowerCase().startsWith("caller")
                  ? "text-zinc-900 font-semibold"
                  : "text-emerald-800 font-semibold";
              return (
                <span key={index}>
                  <span className={speakerClass}>{highlighted.prefix}</span>{" "}
                  {highlighted.rest}
                  {index < lines.length - 1 ? "\n" : ""}
                </span>
              );
            })}
          </pre>
        </div>
      </div>
    </section>
  );
}
