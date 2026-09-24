"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { ErrorMessage } from "@/components/ui/States";
import type { ChatbotInput } from "@/types";
import { SystemPromptEditor } from "./SystemPromptEditor";

export type ChatbotFormErrors = Partial<Record<keyof ChatbotInput, string>>;

export function validateChatbot(values: ChatbotInput): ChatbotFormErrors {
  const errors: ChatbotFormErrors = {};
  if (!values.name.trim()) errors.name = "Give your chatbot a name.";
  else if (values.name.trim().length > 60) errors.name = "Keep the name under 60 characters.";
  if (!values.systemPrompt.trim()) errors.systemPrompt = "A system prompt is required.";
  return errors;
}

interface Props {
  initialValues?: ChatbotInput;
  submitLabel: string;
  submitting: boolean;
  formError?: string | null;
  /** Optional extra section, e.g. the knowledge-base uploader on the create page. */
  children?: ReactNode;
  onSubmit: (values: ChatbotInput) => void;
  onCancel: () => void;
}

const empty: ChatbotInput = { name: "", description: "", systemPrompt: "" };

export function ChatbotForm({
  initialValues = empty,
  submitLabel,
  submitting,
  formError,
  children,
  onSubmit,
  onCancel,
}: Props) {
  const [values, setValues] = useState<ChatbotInput>(initialValues);
  const [errors, setErrors] = useState<ChatbotFormErrors>({});

  function set<K extends keyof ChatbotInput>(key: K, value: ChatbotInput[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const found = validateChatbot(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    onSubmit({
      name: values.name.trim(),
      description: values.description.trim(),
      systemPrompt: values.systemPrompt,
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      <section className="space-y-5">
        <Field label="Chatbot name" htmlFor="name" error={errors.name}>
          <Input
            id="name"
            name="name"
            value={values.name}
            disabled={submitting}
            invalid={Boolean(errors.name)}
            onChange={(event) => set("name", event.target.value)}
            placeholder="Support Assistant"
          />
        </Field>

        <Field
          label="Description"
          htmlFor="description"
          hint="A short summary to help you recognise this chatbot later. Optional."
        >
          <Textarea
            id="description"
            name="description"
            rows={3}
            value={values.description}
            disabled={submitting}
            onChange={(event) => set("description", event.target.value)}
            placeholder="Answers customer questions about billing and shipping."
          />
        </Field>
      </section>

      <section>
        <SystemPromptEditor
          value={values.systemPrompt}
          onChange={(value) => set("systemPrompt", value)}
          error={errors.systemPrompt}
          disabled={submitting}
        />
      </section>

      {children}

      {formError && <ErrorMessage message={formError} />}

      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
