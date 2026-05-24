interface KeyValueItem {
  label: string;
  value: string;
}

interface KeyValueGridProps {
  items: KeyValueItem[];
  columns?: 1 | 2;
}

export function KeyValueGrid({ items, columns = 2 }: KeyValueGridProps) {
  const gridClass =
    columns === 2 ? "grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5" : "space-y-5";

  return (
    <dl className={gridClass}>
      {items.map((item) => (
        <div key={item.label} className="border-b border-zinc-100 pb-4 last:border-0">
          <dt className="eyebrow">{item.label}</dt>
          <dd className="mt-1.5 text-sm text-zinc-900 leading-relaxed">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
