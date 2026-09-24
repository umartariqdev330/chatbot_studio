/** Chatbot configuration endpoints. */
import type { ChatbotInput, ChatbotUpdate } from "@/types";

import { api } from "./api";
import { fromChatbotInput, toChatbot, type ApiChatbot } from "./mappers";

export async function listChatbots() {
  const chatbots = await api.get<ApiChatbot[]>("/chatbots/");
  return chatbots.map(toChatbot);
}

export async function getChatbot(id: string) {
  return toChatbot(await api.get<ApiChatbot>(`/chatbots/${id}/`));
}

export async function createChatbot(input: ChatbotInput) {
  return toChatbot(await api.post<ApiChatbot>("/chatbots/", fromChatbotInput(input)));
}

export async function updateChatbot(id: string, changes: ChatbotUpdate) {
  return toChatbot(await api.patch<ApiChatbot>(`/chatbots/${id}/`, fromChatbotInput(changes)));
}

export async function deleteChatbot(id: string) {
  await api.delete(`/chatbots/${id}/`);
}
