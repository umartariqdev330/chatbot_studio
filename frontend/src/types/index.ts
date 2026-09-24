/** Shared data contracts. These mirror the payloads the Django API will return. */

/** Lifecycle of a knowledge-base file, from selection to being indexed by the backend. */
export type DocumentStatus =
  | "pending"
  | "uploading"
  | "processing"
  | "ready"
  | "failed";

export interface Document {
  id: string;
  name: string;
  size: number;
  status: DocumentStatus;
  /** Only set when status is "failed". */
  error?: string;
  createdAt: string;
}

/** Chatbot configuration. The knowledge base and conversations are kept separate. */
export interface Chatbot {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
  documentCount: number;
  createdAt: string;
  updatedAt: string;
}

/** Body for POST /chatbots/ */
export interface ChatbotInput {
  name: string;
  description: string;
  systemPrompt: string;
}

/** Body for PATCH /chatbots/{id}/ */
export type ChatbotUpdate = Partial<ChatbotInput>;

export type MessageRole = "user" | "assistant";

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  chatbotId: string;
  messages: Message[];
  createdAt: string;
}

/** Response of POST /chatbots/{id}/chat/ */
export interface ChatResponse {
  conversationId: string;
  message: Message;
}
