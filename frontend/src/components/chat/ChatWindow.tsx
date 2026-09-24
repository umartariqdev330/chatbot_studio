"use client";

import { useEffect, useRef } from "react";
import { ErrorMessage } from "@/components/ui/States";
import { BotIcon } from "@/components/ui/icons";
import type { Message } from "@/types";
import { ChatInput } from "./ChatInput";
import { MessageBubble, TypingBubble } from "./MessageBubble";

interface Props {
  chatbotName: string;
  messages: Message[];
  sending: boolean;
  error: string | null;
  onSend: (message: string) => void;
  onRetry: () => void;
}

const suggestions = [
  "What can you help me with?",
  "Summarise the knowledge base",
  "Show me a code example",
];

export function ChatWindow({
  chatbotName,
  messages,
  sending,
  error,
  onSend,
  onRetry,
}: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Keep the newest message in view.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const isEmpty = messages.length === 0 && !sending;

  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-4 py-6 md:px-6">
          {isEmpty ? (
            <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand">
                <BotIcon className="size-6" />
              </span>
              <div>
                <h2 className="font-semibold">Start chatting with {chatbotName}</h2>
                <p className="mt-1 text-sm text-muted">
                  Ask a question and the assistant will answer using its knowledge base.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => onSend(suggestion)}
                    className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm text-muted transition-colors hover:border-brand hover:text-brand"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {sending && <TypingBubble />}
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="shrink-0 border-t border-border bg-background px-4 py-4 md:px-6">
        <div className="mx-auto w-full max-w-3xl space-y-3">
          {error && <ErrorMessage message={error} onRetry={onRetry} />}
          <ChatInput onSend={onSend} disabled={sending} />
          <p className="text-center text-xs text-muted">
            Responses are generated and may be inaccurate. Press Enter to send, Shift + Enter for a
            new line.
          </p>
        </div>
      </div>
    </div>
  );
}
