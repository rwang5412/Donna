"use client";

import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import { SectionCard } from "@/components/ui/SectionCard";

interface CollapsibleSectionProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  accent?: boolean;
  defaultOpen?: boolean;
  collapsibleOnMobile?: boolean;
}

export function CollapsibleSection({
  title,
  subtitle,
  children,
  accent = false,
  defaultOpen = true,
  collapsibleOnMobile = true,
}: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  if (!collapsibleOnMobile) {
    return (
      <SectionCard title={title} subtitle={subtitle} accent={accent}>
        {children}
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title={title}
      subtitle={subtitle}
      accent={accent}
      headerRight={
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="lg:hidden flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-800"
          aria-expanded={open}
        >
          {open ? "Collapse" : "Expand"}
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>
      }
    >
      <div className={`${open ? "block" : "hidden lg:block"}`}>{children}</div>
    </SectionCard>
  );
}
