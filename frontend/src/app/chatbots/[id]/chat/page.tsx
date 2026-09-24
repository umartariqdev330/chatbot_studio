"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ErrorMessage, LoadingState } from "@/components/ui/States";
import { BackIcon, RefreshIcon } from "@/components/ui/icons";
import { useChat } from "@/hooks/useChat";
import { useChatbot } from "@/hooks/useChatbot";

export default function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const { chatbot, loading, error, reload } = useChatbot(id);
  const chat = useChat(id);

  if (loading) return <LoadingState label="Loading chatbot…" />;

  if (error || !chatbot) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-10">
        <ErrorMessage message={error ?? "This chatbot could not be found."} onRetry={reload} />
        <div className="mt-4">
          <ButtonLink href="/dashboard" variant="secondary">
            Back to dashboard
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3 md:px-6">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href={`/chatbots/${id}`}
            aria-label="Back to chatbot"
            className="rounded-lg p-2 text-muted hover:bg-surface-muted hover:text-foreground"
          >
            <BackIcon className="size-5" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate font-semibold">{chatbot.name}</h1>
            <p className="truncate text-xs text-muted">
              {chatbot.documentCount} knowledge-base file
              {chatbot.documentCount === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={chat.reset}
          disabled={chat.sending || chat.messages.length === 0}
        >
          <RefreshIcon className="size-4" />
          <span className="hidden sm:inline">New conversation</span>
        </Button>
      </div>

      <div className="min-h-0 flex-1">
        <ChatWindow
          chatbotName={chatbot.name}
          messages={chat.messages}
          sending={chat.sending}
          error={chat.error}
          onSend={chat.send}
          onRetry={chat.retry}
        />
      </div>
    </div>
  );
}
