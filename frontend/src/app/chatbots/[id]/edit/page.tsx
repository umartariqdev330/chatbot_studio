"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { PageContainer, PageHeader } from "@/components/layout/AppShell";
import { ChatbotForm } from "@/components/chatbots/ChatbotForm";
import { ButtonLink } from "@/components/ui/Button";
import { ErrorMessage, LoadingState } from "@/components/ui/States";
import { useChatbot } from "@/hooks/useChatbot";
import { errorMessage } from "@/services/api";
import { updateChatbot } from "@/services/chatbots";
import type { ChatbotInput } from "@/types";

export default function EditChatbotPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { chatbot, loading, error, reload } = useChatbot(id);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function handleSubmit(values: ChatbotInput) {
    setSaving(true);
    setSaveError(null);
    try {
      await updateChatbot(id, values);
      router.push(`/chatbots/${id}`);
    } catch (caught) {
      setSaveError(errorMessage(caught));
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <PageContainer>
        <LoadingState label="Loading configuration…" />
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
    <PageContainer className="max-w-3xl">
      <PageHeader
        title="Edit configuration"
        description="Change how this chatbot behaves. Its knowledge base is managed on the chatbot page."
      />
      <ChatbotForm
        initialValues={{
          name: chatbot.name,
          description: chatbot.description,
          systemPrompt: chatbot.systemPrompt,
        }}
        submitLabel="Save changes"
        submitting={saving}
        formError={saveError}
        onSubmit={handleSubmit}
        onCancel={() => router.push(`/chatbots/${id}`)}
      />
    </PageContainer>
  );
}
