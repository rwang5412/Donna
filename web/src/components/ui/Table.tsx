import type { ReactNode } from "react";

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return (
    <thead>
      <tr className="border-b border-zinc-200 bg-zinc-50/80">{children}</tr>
    </thead>
  );
}

export function TableHeaderCell({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <th
      scope="col"
      className={`text-left py-3 px-4 text-[10px] font-semibold uppercase tracking-wide text-zinc-500 first:pl-5 last:pr-5 ${className}`}
    >
      {children}
    </th>
  );
}

export function TableBody({ children }: { children: ReactNode }) {
  return <tbody>{children}</tbody>;
}

export function TableRow({
  children,
  index = 0,
  className = "",
  onClick,
}: {
  children: ReactNode;
  index?: number;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <tr
      className={`border-b border-zinc-100 align-top transition-colors ${
        index % 2 === 0 ? "bg-white" : "bg-zinc-50/40"
      } ${onClick ? "cursor-pointer hover:bg-zinc-100/60" : ""} ${className}`}
      onClick={onClick}
    >
      {children}
    </tr>
  );
}

export function TableCell({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <td className={`py-3 px-4 first:pl-5 last:pr-5 ${className}`}>
      {children}
    </td>
  );
}
