export function TableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="panel overflow-hidden animate-pulse motion-reduce:animate-none">
      <div className="panel-header">
        <div className="h-3 w-32 bg-zinc-200 rounded-sm" />
        <div className="mt-2 h-2 w-48 bg-zinc-100 rounded-sm" />
      </div>
      <div className="p-5 space-y-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex gap-4">
            <div className="h-4 flex-1 bg-zinc-100 rounded-sm" />
            <div className="h-4 w-24 bg-zinc-100 rounded-sm" />
            <div className="h-4 w-16 bg-zinc-100 rounded-sm" />
          </div>
        ))}
      </div>
    </div>
  );
}
