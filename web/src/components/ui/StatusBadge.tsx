import { semanticStatusClasses } from "@/lib/format";
import type { SemanticStatus } from "@/types/ui";

interface StatusBadgeProps {
  label: string;
  status: SemanticStatus;
  size?: "sm" | "lg";
}

export function StatusBadge({ label, status, size = "sm" }: StatusBadgeProps) {
  const sizeClasses =
    size === "lg"
      ? "px-4 py-2 text-base font-semibold tracking-wide"
      : "px-2.5 py-1 text-xs font-semibold uppercase tracking-wide";

  return (
    <span
      className={`inline-block border rounded-sm ${sizeClasses} ${semanticStatusClasses(status)}`}
    >
      {label}
    </span>
  );
}
