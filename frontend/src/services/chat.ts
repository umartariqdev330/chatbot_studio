/** Conversation endpoints. */
import { api } from "./api";
import {
  toChatResponse,
  toConversation,
  type ApiChatResponse,
  type ApiConversation,
} from "./mappers";

export async function sendMessage(
  chatbotId: string,
  message: string,
  conversationId?: string,
) {
  const response = await api.post<ApiChatResponse>(`/chatbots/${chatbotId}/chat/`, {
    message,
    conversation_id: conversationId,
  });
  return toChatResponse(response);
}

export async function getConversation(id: string) {
  return toConversation(await api.get<ApiConversation>(`/conversations/${id}/`));
}
