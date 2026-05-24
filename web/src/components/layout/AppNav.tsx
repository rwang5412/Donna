"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "New Intake" },
  { href: "/decisions", label: "Decision Log" },
];

interface AppNavProps {
  decisionCount?: number;
}

export function AppNav({ decisionCount = 0 }: AppNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="flex items-center gap-1 border border-zinc-200 bg-zinc-50 p-1 rounded-sm"
    >
      {NAV_ITEMS.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`relative inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-sm transition-colors ${
              isActive
                ? "bg-white text-zinc-900 border border-zinc-200 shadow-sm"
                : "text-zinc-600 hover:text-zinc-900 hover:bg-white/60"
            }`}
          >
            {item.label}
            {item.href === "/decisions" && decisionCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-sm bg-zinc-900 px-1 text-[10px] font-semibold text-white tabular-nums">
                {decisionCount > 99 ? "99+" : decisionCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
