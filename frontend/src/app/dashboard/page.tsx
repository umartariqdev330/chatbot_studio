"use client";

import { useState } from "react";
import { PageContainer, PageHeader } from "@/components/layout/AppShell";
import { ChatbotCard } from "@/components/chatbots/ChatbotCard";
import { ButtonLink, Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorMessage, LoadingState } from "@/components/ui/States";
import { BotIcon, PlusIcon } from "@/components/ui/icons";
import { useChatbots } from "@/hooks/useChatbots";
import type { Chatbot } from "@/types";

export default function DashboardPage() {
  const { chatbots, loading, error, reload, remove, deletingId } = useChatbots();
  const [pendingDelete, setPendingDelete] = useState<Chatbot | null>(null);

  async function confirmDelete() {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    await remove(target.id);
  }

  return (
    <PageContainer>
      <PageHeader
        title="Your chatbots"
        description="Each chatbot has its own instructions and knowledge base."
      />

      {loading ? (
        <LoadingState label="Loading your chatbots…" />
      ) : error ? (
        <ErrorMessage message={error} onRetry={reload} />
      ) : chatbots.length === 0 ? (
        <EmptyState
          icon={<BotIcon className="size-6" />}
          title="No chatbots yet"
          description="Create your first chatbot, give it a system prompt, and upload the documents it should answer from."
          action={
            <ButtonLink href="/chatbots/new">
              <PlusIcon className="size-4" />
              Create chatbot
            </ButtonLink>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {chatbots.map((chatbot) => (
            <ChatbotCard
              key={chatbot.id}
              chatbot={chatbot}
              deleting={deletingId === chatbot.id}
              onDelete={setPendingDelete}
            />
          ))}
        </div>
      )}

      <Modal
        open={pendingDelete !== null}
        title={`Delete "${pendingDelete?.name ?? ""}"?`}
        description="This removes the chatbot, its knowledge base, and its conversations. This cannot be undone."
        onClose={() => setPendingDelete(null)}
      >
        <Button variant="secondary" onClick={() => setPendingDelete(null)}>
          Cancel
        </Button>
        <Button variant="danger" onClick={confirmDelete}>
          Delete chatbot
        </Button>
      </Modal>
    </PageContainer>
  );
}
