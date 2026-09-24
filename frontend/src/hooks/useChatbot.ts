"use client";

import { useCallback } from "react";
import { getChatbot } from "@/services/chatbots";
import { useFetch } from "./useFetch";

export function useChatbot(id: string) {
  const fetcher = useCallback(() => getChatbot(id), [id]);
  const { data, loading, error, reload } = useFetch(fetcher);

  return { chatbot: data, loading, error, reload: () => void reload() };
}
