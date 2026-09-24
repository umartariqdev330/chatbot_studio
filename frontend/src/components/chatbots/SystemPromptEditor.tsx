"use client";

import { Field, Textarea } from "@/components/ui/Field";

const EXAMPLE = `You are a professional customer support assistant.

Answer questions using the company's knowledge base.
Be concise and professional.
If information is unavailable, clearly say that you do not have enough information.`;

interface Props {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

/** Large free-form editor. The user's prompt is never rewritten automatically. */
export function SystemPromptEditor({ value, onChange, error, disabled }: Props) {
  return (
    <Field
      label="System prompt"
      htmlFor="systemPrompt"
      error={error}
      hint="This controls how your chatbot behaves and replies. Uploaded files are used separately as its knowledge base."
    >
      <Textarea
        id="systemPrompt"
        name="systemPrompt"
        rows={12}
        value={value}
        disabled={disabled}
        invalid={Boolean(error)}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Describe the assistant's role, tone, and rules…"
        className="font-mono text-[13px] leading-relaxed"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>{value.length} characters</span>
        {value.trim() === "" && (
          <button
            type="button"
            onClick={() => onChange(EXAMPLE)}
            className="font-medium text-brand hover:underline"
          >
            Use an example prompt
          </button>
        )}
      </div>
    </Field>
  );
}
