export function TypingIndicator() {
  return (
    <div className="flex justify-start" aria-live="polite" aria-label="Screener is typing">
      <div className="border border-zinc-200 bg-white rounded-sm px-4 py-3">
        <div className="flex items-center gap-1.5">
          <span className="sr-only">Screener is typing</span>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="h-1.5 w-1.5 rounded-full bg-zinc-400 animate-typing-dot motion-reduce:animate-none"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
