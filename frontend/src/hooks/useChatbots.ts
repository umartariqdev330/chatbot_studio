"use client";

import { useCallback, useState } from "react";
import { errorMessage } from "@/services/api";
import { deleteChatbot, listChatbots } from "@/services/chatbots";
import { useFetch } from "./useFetch";

export function useChatbots() {
  const { data, loading, error, setData, setError, reload } = useFetch(listChatbots);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const remove = useCallback(
    async (id: string) => {
      setDeletingId(id);
      try {
        await deleteChatbot(id);
        setData((current) => (current ?? []).filter((chatbot) => chatbot.id !== id));
        setError(null);
      } catch (caught) {
        setError(errorMessage(caught));
      } finally {
        setDeletingId(null);
      }
    },
    [setData, setError],
  );

  return {
    chatbots: data ?? [],
    loading,
    error,
    reload: () => void reload(),
    remove,
    deletingId,
  };
}
