"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import {
  formatClaimType,
  formatCurrency,
  formatList,
  formatRecommendation,
  recommendationSemanticStatus,
} from "@/lib/format";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/Table";
import { SectionCard } from "@/components/ui/SectionCard";
import type { DecisionLogEntry } from "@/types/decision-log";

interface DecisionLogTableProps {
  entries: DecisionLogEntry[];
}

function formatRecordedAt(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function outcomeLabel(outcome: DecisionLogEntry["human_decision"]): string {
  if (outcome === "flagged") {
    return "FLAGGED";
  }
  return formatRecommendation(outcome);
}

function outcomeStatus(
  entry: DecisionLogEntry
): "clear" | "review" | "blocked" {
  if (entry.human_decision === "flagged") {
    return "review";
  }
  return recommendationSemanticStatus(entry.human_decision);
}

export function DecisionLogTable({ entries }: DecisionLogTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const sortedEntries = useMemo(
    () =>
      [...entries].sort(
        (a, b) =>
          new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
      ),
    [entries]
  );

  useEffect(() => {
    if (typeof window === "undefined" || !window.location.hash) {
      return;
    }
    const id = window.location.hash.slice(1);
    if (sortedEntries.some((entry) => entry.id === id)) {
      setExpandedId(id);
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  }, [sortedEntries]);

  if (entries.length === 0) {
    return (
      <SectionCard title="No Decisions Yet" subtitle="Audit trail is empty">
        <p className="text-sm text-zinc-600 leading-relaxed">
          Decisions are recorded when an attorney approves, passes, or flags a
          case during human review. Run an intake analysis and submit a decision
          to populate this log.
        </p>
      </SectionCard>
    );
  }

  return (
    <>
      <div className="md:hidden space-y-3">
        {sortedEntries.map((entry) => (
          <article
            key={entry.id}
            id={entry.id}
            className="panel p-4 animate-fade-in"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-zinc-500">
                  {formatRecordedAt(entry.recorded_at)}
                </p>
                <p className="mt-1 font-mono text-sm text-zinc-900">
                  {entry.matter_ref ?? "—"}
                </p>
              </div>
              <StatusBadge
                label={outcomeLabel(entry.human_decision)}
                status={outcomeStatus(entry)}
              />
            </div>
            <p className="mt-3 text-sm text-zinc-700">
              {formatList(entry.parties)} vs {formatList(entry.adverse_parties)}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-zinc-600">
              <span>AI: {formatRecommendation(entry.predicted_recommendation)}</span>
              <span>·</span>
              <span>EV: {formatCurrency(entry.predicted_ev)}</span>
              <span>·</span>
              <span>{entry.reviewer ?? "—"}</span>
            </div>
            {(entry.reviewer_notes || entry.terminal_reason) && (
              <button
                type="button"
                onClick={() =>
                  setExpandedId((current) =>
                    current === entry.id ? null : entry.id
                  )
                }
                className="mt-3 text-xs text-zinc-500 underline underline-offset-2"
              >
                {expandedId === entry.id ? "Hide details" : "Show details"}
              </button>
            )}
            {expandedId === entry.id && (
              <div className="mt-3 border-t border-zinc-100 pt-3 space-y-2 text-sm text-zinc-700">
                {entry.reviewer_notes && <p>{entry.reviewer_notes}</p>}
                {entry.terminal_reason && (
                  <p className="text-zinc-500">{entry.terminal_reason}</p>
                )}
              </div>
            )}
          </article>
        ))}
      </div>

      <SectionCard
        title="Recorded Decisions"
        subtitle={`${entries.length} matter${entries.length === 1 ? "" : "s"} in audit trail · newest first`}
        noPadding
        className="hidden md:block"
      >
        <Table>
          <TableHead>
            <TableHeaderCell>Recorded</TableHeaderCell>
            <TableHeaderCell>Matter</TableHeaderCell>
            <TableHeaderCell>Parties</TableHeaderCell>
            <TableHeaderCell>Claim</TableHeaderCell>
            <TableHeaderCell>AI Rec</TableHeaderCell>
            <TableHeaderCell>EV</TableHeaderCell>
            <TableHeaderCell>Decision</TableHeaderCell>
            <TableHeaderCell>Reviewer</TableHeaderCell>
            <TableHeaderCell>Override</TableHeaderCell>
          </TableHead>
          <TableBody>
            {sortedEntries.map((entry, index) => {
              const isExpanded = expandedId === entry.id;
              return (
                <Fragment key={entry.id}>
                  <TableRow
                    index={index}
                    onClick={() =>
                      setExpandedId((current) =>
                        current === entry.id ? null : entry.id
                      )
                    }
                  >
                    <TableCell className="text-xs text-zinc-600 whitespace-nowrap">
                      {formatRecordedAt(entry.recorded_at)}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-zinc-800">
                      {entry.matter_ref ?? "—"}
                    </TableCell>
                    <TableCell className="text-zinc-700 max-w-[180px]">
                      <p className="truncate">{formatList(entry.parties)}</p>
                      <p className="text-xs text-zinc-500 truncate mt-0.5">
                        vs {formatList(entry.adverse_parties)}
                      </p>
                    </TableCell>
                    <TableCell className="text-zinc-700 whitespace-nowrap">
                      {formatClaimType(entry.claim_type)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        label={formatRecommendation(entry.predicted_recommendation)}
                        status={recommendationSemanticStatus(
                          entry.predicted_recommendation
                        )}
                      />
                    </TableCell>
                    <TableCell className="tabular-nums text-zinc-700 whitespace-nowrap">
                      {formatCurrency(entry.predicted_ev)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        label={outcomeLabel(entry.human_decision)}
                        status={outcomeStatus(entry)}
                      />
                    </TableCell>
                    <TableCell className="text-zinc-700 whitespace-nowrap">
                      {entry.reviewer ?? "—"}
                    </TableCell>
                    <TableCell className="text-zinc-700 whitespace-nowrap">
                      {entry.human_decision === "flagged"
                        ? "—"
                        : entry.human_override
                          ? "Yes"
                          : "No"}
                    </TableCell>
                  </TableRow>
                  {isExpanded && (entry.reviewer_notes || entry.terminal_reason) && (
                    <tr key={`${entry.id}-details`} className="bg-zinc-50/60">
                      <td colSpan={9} className="px-5 py-4 text-sm text-zinc-700">
                        {entry.reviewer_notes && (
                          <p className="leading-relaxed">{entry.reviewer_notes}</p>
                        )}
                        {entry.terminal_reason && (
                          <p className="mt-2 text-zinc-500">{entry.terminal_reason}</p>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </SectionCard>
    </>
  );
}
