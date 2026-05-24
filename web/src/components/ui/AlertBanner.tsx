import { AlertTriangle, Info } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";

type AlertVariant = "error" | "warning" | "info";

interface AlertBannerProps {
  variant?: AlertVariant;
  title?: string;
  message: string;
  onRetry?: () => void;
  action?: ReactNode;
}

const variantStyles: Record<
  AlertVariant,
  { container: string; icon: string; title: string; message: string }
> = {
  error: {
    container: "border-red-200 bg-red-50",
    icon: "text-red-700",
    title: "text-red-900",
    message: "text-red-700",
  },
  warning: {
    container: "border-amber-200 bg-amber-50",
    icon: "text-amber-700",
    title: "text-amber-900",
    message: "text-amber-800",
  },
  info: {
    container: "border-zinc-200 bg-zinc-50",
    icon: "text-zinc-600",
    title: "text-zinc-900",
    message: "text-zinc-700",
  },
};

export function AlertBanner({
  variant = "error",
  title,
  message,
  onRetry,
  action,
}: AlertBannerProps) {
  const styles = variantStyles[variant];
  const Icon = variant === "info" ? Info : AlertTriangle;
  const defaultTitle =
    variant === "error"
      ? "Analysis failed"
      : variant === "warning"
        ? "Attention required"
        : "Notice";

  return (
    <div
      role="alert"
      className={`animate-fade-in flex items-start gap-3 border px-4 py-3 rounded-sm ${styles.container}`}
    >
      <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${styles.icon}`} />
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold ${styles.title}`}>
          {title ?? defaultTitle}
        </p>
        <p className={`mt-1 text-sm ${styles.message}`}>{message}</p>
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} className="shrink-0">
          Retry
        </Button>
      )}
      {action}
    </div>
  );
}
