/**
 * Translation between the Django wire format and the app's types.
 *
 * The API speaks snake_case and MongoDB `_id`; the UI speaks camelCase and `id`.
 * Keeping the conversion here means components never see the wire shape, and a
 * backend field rename only touches this file.
 */

import type {
  Chatbot,
  ChatbotInput,
  ChatbotUpdate,
  ChatResponse,
  Conversation,
  Document,
  DocumentStatus,
  Message,
  MessageRole,
} from "@/types";

export interface ApiChatbot {
  _id: string;
  name: string;
  description: string;
  system_prompt: string;
  document_count: number;
  created_at: string;
  updated_at: string;
}

export interface ApiDocument {
  _id: string;
  name: string;
  size: number;
  status: DocumentStatus;
  error: string;
  chunk_count: number;
  created_at: string;
  updated_at: string;
}

export interface ApiMessage {
  _id: string;
  role: MessageRole;
  content: string;
  created_at: string;
}

export interface ApiConversation {
  _id: string;
  chatbot_id: string;
  created_at: string;
  messages?: ApiMessage[];
}

export interface ApiChatResponse {
  conversation_id: string;
  message: ApiMessage;
}

export function toChatbot(chatbot: ApiChatbot): Chatbot {
  return {
    id: chatbot._id,
    name: chatbot.name,
    description: chatbot.description,
    systemPrompt: chatbot.system_prompt,
    documentCount: chatbot.document_count,
    createdAt: chatbot.created_at,
    updatedAt: chatbot.updated_at,
  };
}

export function toDocument(document: ApiDocument): Document {
  return {
    id: document._id,
    name: document.name,
    size: document.size,
    status: document.status,
    error: document.error || undefined,
    createdAt: document.created_at,
  };
}

export function toMessage(message: ApiMessage): Message {
  return {
    id: message._id,
    role: message.role,
    content: message.content,
    createdAt: message.created_at,
  };
}

export function toConversation(conversation: ApiConversation): Conversation {
  return {
    id: conversation._id,
    chatbotId: conversation.chatbot_id,
    messages: (conversation.messages ?? []).map(toMessage),
    createdAt: conversation.created_at,
  };
}

export function toChatResponse(response: ApiChatResponse): ChatResponse {
  return {
    conversationId: response.conversation_id,
    message: toMessage(response.message),
  };
}

/** Request direction: the API expects `system_prompt`. */
export function fromChatbotInput(input: ChatbotInput | ChatbotUpdate) {
  return {
    ...(input.name !== undefined && { name: input.name }),
    ...(input.description !== undefined && { description: input.description }),
    ...(input.systemPrompt !== undefined && { system_prompt: input.systemPrompt }),
  };
}
