"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageContainer, PageHeader } from "@/components/layout/AppShell";
import { ChatbotForm } from "@/components/chatbots/ChatbotForm";
import { FileList } from "@/components/documents/FileList";
import { FileUploader } from "@/components/documents/FileUploader";
import { Field } from "@/components/ui/Field";
import { errorMessage } from "@/services/api";
import { createChatbot } from "@/services/chatbots";
import { uploadDocuments } from "@/services/documents";
import type { ChatbotInput } from "@/types";

export default function CreateChatbotPage() {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(values: ChatbotInput) {
    setSubmitting(true);
    setFormError(null);
    try {
      const chatbot = await createChatbot(values);
      if (files.length === 0) {
        router.push(`/chatbots/${chatbot.id}`);
        return;
      }
      try {
        await uploadDocuments(chatbot.id, files);
        router.push(`/chatbots/${chatbot.id}`);
      } catch {
        // The chatbot exists, so send the user there to retry the upload.
        router.push(`/chatbots/${chatbot.id}?uploadFailed=1`);
      }
    } catch (caught) {
      setFormError(errorMessage(caught));
      setSubmitting(false);
    }
  }

  return (
    <PageContainer className="max-w-3xl">
      <PageHeader
        title="Create a chatbot"
        description="Set how your assistant behaves, then give it the documents it should answer from."
      />

      <ChatbotForm
        submitLabel={submitting && files.length > 0 ? "Uploading files…" : "Create chatbot"}
        submitting={submitting}
        formError={formError}
        onSubmit={handleSubmit}
        onCancel={() => router.push("/dashboard")}
      >
        <section>
          <Field
            label="Knowledge base"
            htmlFor="files"
            hint="These files are sent to the server, which will process them into the chatbot's knowledge base. You can add more later."
          >
            <div id="files" className="space-y-3">
              <FileUploader
                disabled={submitting}
                onFiles={(selected) => setFiles((current) => [...current, ...selected])}
              />
              <FileList
                files={files}
                disabled={submitting}
                onRemove={(index) =>
                  setFiles((current) => current.filter((_, position) => position !== index))
                }
              />
            </div>
          </Field>
        </section>
      </ChatbotForm>
    </PageContainer>
  );
}
