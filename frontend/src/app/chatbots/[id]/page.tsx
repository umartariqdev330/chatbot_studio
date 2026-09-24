"use client";

import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { PageContainer, PageHeader } from "@/components/layout/AppShell";
import { DocumentCard } from "@/components/documents/DocumentCard";
import { FileUploader } from "@/components/documents/FileUploader";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorMessage, LoadingState } from "@/components/ui/States";
import { ChatIcon, FileIcon, SettingsIcon } from "@/components/ui/icons";
import { useChatbot } from "@/hooks/useChatbot";
import { useDocuments } from "@/hooks/useDocuments";
import { formatDate } from "@/lib/utils";
import type { Document } from "@/types";

export default function ChatbotDetailsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ChatbotDetails />
    </Suspense>
  );
}

function ChatbotDetails() {
  const { id } = useParams<{ id: string }>();
  const uploadFailed = useSearchParams().get("uploadFailed") === "1";
  const { chatbot, loading, error, reload } = useChatbot(id);

  if (loading) {
    return (
      <PageContainer>
        <LoadingState label="Loading chatbot…" />
      </PageContainer>
    );
  }

  if (error || !chatbot) {
    return (
      <PageContainer>
        <ErrorMessage message={error ?? "This chatbot could not be found."} onRetry={reload} />
        <div className="mt-4">
          <ButtonLink href="/dashboard" variant="secondary">
            Back to dashboard
          </ButtonLink>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title={chatbot.name}
        description={chatbot.description || "No description"}
        actions={
          <>
            <ButtonLink href={`/chatbots/${chatbot.id}/edit`} variant="secondary">
              <SettingsIcon className="size-4" />
              Edit configuration
            </ButtonLink>
            <ButtonLink href={`/chatbots/${chatbot.id}/chat`}>
              <ChatIcon className="size-4" />
              Open chat
            </ButtonLink>
          </>
        }
      />

      <p className="mb-6 text-sm text-muted">Created {formatDate(chatbot.createdAt)}</p>

      {uploadFailed && (
        <ErrorMessage
          className="mb-6"
          message="Your chatbot was created, but the files could not be uploaded. Try adding them again below."
        />
      )}

      <div className="space-y-6">
        <Card>
          <CardHeader
            title="System prompt"
            description="The instructions that shape every reply."
          />
          <pre className="overflow-x-auto whitespace-pre-wrap px-5 py-4 font-mono text-[13px] leading-relaxed">
            {chatbot.systemPrompt}
          </pre>
        </Card>

        <KnowledgeBase chatbotId={chatbot.id} />
      </div>
    </PageContainer>
  );
}

function KnowledgeBase({ chatbotId }: { chatbotId: string }) {
  const { documents, loading, error, uploading, progress, deletingId, upload, remove, reload } =
    useDocuments(chatbotId);
  const [pendingDelete, setPendingDelete] = useState<Document | null>(null);

  async function confirmDelete() {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    await remove(target.id);
  }

  return (
    <Card>
      <CardHeader
        title="Knowledge base"
        description="Files the server processes so the chatbot can answer from them."
      />
      <div className="space-y-4 px-5 py-4">
        <FileUploader
          disabled={uploading}
          progress={uploading ? progress : null}
          onFiles={(files) => void upload(files)}
        />

        {error && <ErrorMessage message={error} onRetry={() => void reload()} />}

        {loading ? (
          <LoadingState label="Loading files…" className="py-10" />
        ) : documents.length === 0 ? (
          <EmptyState
            icon={<FileIcon className="size-6" />}
            title="No files yet"
            description="Upload PDFs, Word documents, spreadsheets, or notes for this chatbot to learn from."
          />
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {documents.map((document) => (
              <DocumentCard
                key={document.id}
                document={document}
                removing={deletingId === document.id}
                onRemove={setPendingDelete}
              />
            ))}
          </ul>
        )}
      </div>

      <Modal
        open={pendingDelete !== null}
        title="Remove this file?"
        description={`"${pendingDelete?.name ?? ""}" will be removed from the knowledge base.`}
        onClose={() => setPendingDelete(null)}
      >
        <Button variant="secondary" onClick={() => setPendingDelete(null)}>
          Cancel
        </Button>
        <Button variant="danger" onClick={confirmDelete}>
          Remove file
        </Button>
      </Modal>
    </Card>
  );
}
