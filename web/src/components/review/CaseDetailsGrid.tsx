import {
  formatClaimType,
  formatCurrency,
  formatList,
} from "@/lib/format";
import { KeyValueGrid } from "@/components/ui/KeyValueGrid";
import { SectionCard } from "@/components/ui/SectionCard";
import type { CaseState } from "@/types/intake";

interface CaseDetailsGridProps {
  state: CaseState;
  embedded?: boolean;
}

export function CaseDetailsGrid({ state, embedded = false }: CaseDetailsGridProps) {
  const items = [
    { label: "Parties", value: formatList(state.parties) },
    { label: "Adverse Parties", value: formatList(state.adverse_parties) },
    { label: "Claim Type", value: formatClaimType(state.claim_type) },
    { label: "Jurisdiction", value: state.jurisdiction ?? "—" },
    { label: "Forum", value: state.forum ?? "—" },
    { label: "Incident Date", value: state.incident_date ?? "—" },
    { label: "Discovery Date", value: state.discovery_date ?? "—" },
    {
      label: "Claimed Damages",
      value: formatCurrency(state.claimed_amount),
    },
    {
      label: "Liability Strength",
      value: state.liability_strength
        ? state.liability_strength.charAt(0).toUpperCase() +
          state.liability_strength.slice(1)
        : "—",
    },
    {
      label: "Fact Summary",
      value: state.fact_summary ?? "—",
    },
  ];

  const content = <KeyValueGrid items={items} columns={2} />;

  if (embedded) {
    return content;
  }

  return (
    <SectionCard title="Case Details" subtitle="Extracted from transcript">
      {content}
    </SectionCard>
  );
}
