import { formatClaimType, formatCurrency } from "@/lib/format";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/Table";
import { SectionCard } from "@/components/ui/SectionCard";
import type { Comparable } from "@/types/intake";

interface ComparablesTableProps {
  comparables: Comparable[];
  limit?: number;
  embedded?: boolean;
}

export function ComparablesTable({
  comparables,
  limit = 3,
  embedded = false,
}: ComparablesTableProps) {
  const rows = comparables.slice(0, limit);

  const content =
    rows.length === 0 ? (
      <p className="text-sm text-zinc-500">
        No comparables retrieved — pipeline halted before RAG step.
      </p>
    ) : (
      <Table>
        <TableHead>
          <TableHeaderCell>Matter ID</TableHeaderCell>
          <TableHeaderCell>Claim Type</TableHeaderCell>
          <TableHeaderCell>Jurisdiction</TableHeaderCell>
          <TableHeaderCell>Outcome</TableHeaderCell>
          <TableHeaderCell>Recovery</TableHeaderCell>
          <TableHeaderCell>Similarity</TableHeaderCell>
        </TableHead>
        <TableBody>
          {rows.map((row, index) => (
            <TableRow key={row.matter_id} index={index}>
              <TableCell className="font-mono text-xs text-zinc-800">
                {row.matter_id}
              </TableCell>
              <TableCell className="text-zinc-700">
                {formatClaimType(row.claim_type)}
              </TableCell>
              <TableCell className="text-zinc-700">{row.jurisdiction}</TableCell>
              <TableCell>
                <span
                  className={`inline-block px-1.5 py-0.5 text-xs font-medium rounded-sm border ${
                    row.won ? "status-clear" : "status-blocked"
                  }`}
                >
                  {row.won ? "Won" : "Lost"}
                </span>
              </TableCell>
              <TableCell className="tabular-nums text-zinc-700">
                {formatCurrency(row.outcome_amount)}
              </TableCell>
              <TableCell className="tabular-nums font-medium text-zinc-800">
                {(row.similarity * 100).toFixed(0)}%
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );

  if (embedded) {
    return content;
  }

  return (
    <SectionCard
      title="Top Comparables"
      subtitle="Retrieved from historical matter store"
      noPadding={rows.length > 0}
    >
      {rows.length === 0 ? content : <div className="p-0">{content}</div>}
    </SectionCard>
  );
}
