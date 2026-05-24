import type { ChatMessage } from "@/types/guided-intake";

interface ChatMessageBubbleProps {
  message: ChatMessage;
}

export function ChatMessageBubble({ message }: ChatMessageBubbleProps) {
  const isScreener = message.role === "screener";

  return (
    <div
      className={`flex ${isScreener ? "justify-start" : "justify-end"}`}
    >
      <div
        className={`max-w-[85%] sm:max-w-[75%] rounded-sm border px-4 py-3 ${
          isScreener
            ? "border-zinc-200 bg-white text-zinc-800"
            : "border-zinc-800 bg-zinc-900 text-white"
        }`}
      >
        <p className="text-[10px] font-semibold uppercase tracking-wide mb-1.5 opacity-70">
          {isScreener ? "Intake Screener" : "Prospective Client"}
        </p>
        <p className="text-sm leading-relaxed whitespace-pre-wrap">
          {message.content}
        </p>
      </div>
    </div>
  );
}
