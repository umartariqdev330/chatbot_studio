"use client";

import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { BotIcon, ChatIcon, FileIcon, TrashIcon } from "@/components/ui/icons";
import { formatDate } from "@/lib/utils";
import type { Chatbot } from "@/types";

interface Props {
  chatbot: Chatbot;
  onDelete: (chatbot: Chatbot) => void;
  deleting: boolean;
}

export function ChatbotCard({ chatbot, onDelete, deleting }: Props) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
          <BotIcon />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{chatbot.name}</h3>
          <p className="mt-1 line-clamp-2 text-sm text-muted">
            {chatbot.description || "No description"}
          </p>
        </div>
      </div>

      <dl className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <div className="flex items-center gap-1.5">
          <FileIcon className="size-4" />
          <dt className="sr-only">Knowledge-base files</dt>
          <dd>
            {chatbot.documentCount} file{chatbot.documentCount === 1 ? "" : "s"}
          </dd>
        </div>
        <div>
          <dt className="sr-only">Created</dt>
          <dd>Created {formatDate(chatbot.createdAt)}</dd>
        </div>
      </dl>

      <div className="mt-5 flex items-center gap-2 border-t border-border pt-4">
        <ButtonLink href={`/chatbots/${chatbot.id}`} size="sm" variant="secondary">
          Open
        </ButtonLink>
        <ButtonLink href={`/chatbots/${chatbot.id}/chat`} size="sm">
          <ChatIcon className="size-4" />
          Chat
        </ButtonLink>
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto hover:text-danger"
          loading={deleting}
          onClick={() => onDelete(chatbot)}
          aria-label={`Delete ${chatbot.name}`}
        >
          {!deleting && <TrashIcon className="size-4" />}
        </Button>
      </div>
    </Card>
  );
}
