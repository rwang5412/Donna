interface ProgressBarProps {
  value: number;
  size?: "sm" | "md";
  className?: string;
}

export function ProgressBar({
  value,
  size = "md",
  className = "",
}: ProgressBarProps) {
  const height = size === "sm" ? "h-1" : "h-1.5";
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div
      className={`w-full bg-zinc-100 rounded-sm overflow-hidden ${height} ${className}`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full bg-zinc-900 transition-all duration-500 ease-out motion-reduce:transition-none"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
