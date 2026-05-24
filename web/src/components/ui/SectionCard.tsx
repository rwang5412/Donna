import type { ReactNode } from "react";

interface SectionCardProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  accent?: boolean;
  headerRight?: ReactNode;
  noPadding?: boolean;
  className?: string;
}

export function SectionCard({
  title,
  subtitle,
  children,
  accent = false,
  headerRight,
  noPadding = false,
  className = "",
}: SectionCardProps) {
  return (
    <section className={`panel overflow-hidden ${className}`}>
      <div
        className={`panel-header flex items-start justify-between gap-4 ${accent ? "border-l-[3px] border-l-zinc-900" : ""}`}
      >
        <div>
          <h3 className="eyebrow">{title}</h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-zinc-500">{subtitle}</p>
          )}
        </div>
        {headerRight}
      </div>
      <div className={noPadding ? "" : "p-5"}>{children}</div>
    </section>
  );
}
