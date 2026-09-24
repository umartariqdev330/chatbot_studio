import { BotIcon } from "@/components/ui/icons";
import { formatTime } from "@/lib/utils";
import type { Message } from "@/types";
import { Markdown } from "./Markdown";

export function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
          <BotIcon className="size-5" />
        </span>
      )}
      <div className={`max-w-[85%] md:max-w-[75%] ${isUser ? "items-end" : "items-start"}`}>
        <div
          className={
            isUser
              ? "rounded-2xl rounded-br-sm bg-brand px-4 py-2.5 text-sm leading-relaxed text-white whitespace-pre-wrap"
              : "rounded-2xl rounded-bl-sm border border-border bg-surface px-4 py-2.5"
          }
        >
          {isUser ? message.content : <Markdown content={message.content} />}
        </div>
        <time
          dateTime={message.createdAt}
          className={`mt-1 block text-xs text-muted ${isUser ? "text-right" : ""}`}
        >
          {formatTime(message.createdAt)}
        </time>
      </div>
    </div>
  );
}

/** Shown while the assistant is generating a reply. */
export function TypingBubble() {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
        <BotIcon className="size-5" />
      </span>
      <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-border bg-surface px-4 py-3.5">
        <span className="sr-only">The assistant is typing</span>
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="size-1.5 animate-bounce rounded-full bg-muted"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
