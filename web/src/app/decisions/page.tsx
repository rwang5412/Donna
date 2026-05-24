"use client";

import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { DecisionLogTable } from "@/components/decisions/DecisionLogTable";
import { useDecisionLogContext } from "@/components/providers/DecisionLogProvider";
import { TableSkeleton } from "@/components/ui/TableSkeleton";

export default function DecisionsPage() {
  const { entries, loaded } = useDecisionLogContext();

  return (
    <AppShell showStepper={false}>
      <PageHeader
        eyebrow="Audit Trail"
        title="Decision Log"
        description="Immutable record of attorney decisions on screened intakes. Each row captures the AI recommendation, final decision, and reviewer override status."
      />
      {!loaded ? (
        <TableSkeleton rows={5} />
      ) : (
        <DecisionLogTable entries={entries} />
      )}
      <footer className="mt-10 pt-6 border-t border-zinc-200">
        <p className="text-xs text-zinc-500 leading-relaxed">
          Decisions persist in browser storage for this demo. When the Python
          backend is connected, this log will mirror{" "}
          <code className="font-mono text-zinc-700">data/matter_store.json</code>.
          {" "}
          <Link
            href="/"
            className="underline underline-offset-2 hover:text-zinc-800"
          >
            Run a new intake
          </Link>
        </p>
      </footer>
    </AppShell>
  );
}
