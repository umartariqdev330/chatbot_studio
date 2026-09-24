"use client";

import { useCallback, useState } from "react";
import { errorMessage } from "@/services/api";
import { sendMessage } from "@/services/chat";
import type { Message } from "@/types";

/** Conversation state for one chatbot. Kept apart from config and documents. */
export function useChat(chatbotId: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The message to resend when the user retries a failed request. */
  const [failed, setFailed] = useState<string | null>(null);

  const deliver = useCallback(
    async (text: string) => {
      setSending(true);
      setError(null);
      try {
        const response = await sendMessage(chatbotId, text, conversationId);
        setConversationId(response.conversationId);
        setMessages((current) => [...current, response.message]);
        setFailed(null);
      } catch (caught) {
        setError(errorMessage(caught));
        setFailed(text);
      } finally {
        setSending(false);
      }
    },
    [chatbotId, conversationId],
  );

  const send = useCallback(
    (content: string) => {
      const text = content.trim();
      if (!text || sending) return;
      setMessages((current) => [
        ...current,
        {
          id: `local-${Date.now()}`,
          role: "user",
          content: text,
          createdAt: new Date().toISOString(),
        },
      ]);
      void deliver(text);
    },
    [deliver, sending],
  );

  const retry = useCallback(() => {
    if (failed && !sending) void deliver(failed);
  }, [failed, sending, deliver]);

  const reset = useCallback(() => {
    setMessages([]);
    setConversationId(undefined);
    setError(null);
    setFailed(null);
  }, []);

  return { messages, conversationId, sending, error, send, retry, reset };
}
