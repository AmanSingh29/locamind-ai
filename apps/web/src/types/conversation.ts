export type MessageRole = "USER" | "ASSISTANT" | "SYSTEM";

export interface ConversationMessage {
  id: string;
  role: MessageRole;
  content: string;
  model?: string | null;
  conversationId: string;
  createdAt: string;
}

export interface ConversationPreviewMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  title: string;
  isFavorite: boolean;
  isArchived: boolean;
  model?: string | null;
  lastMessageAt?: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    messages: number;
  };
  messages?: ConversationPreviewMessage[];
}

export interface ConversationDetail extends Conversation {
  messages: ConversationMessage[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ListConversationsResponse {
  conversations: Conversation[];
  pagination: PaginationMeta;
}

export interface ListConversationsParams {
  page?: number;
  limit?: number;
  isFavorite?: boolean;
  isArchived?: boolean;
  search?: string;
  sortBy?: "updatedAt" | "createdAt" | "lastMessageAt";
  sortOrder?: "asc" | "desc";
}

export interface CreateConversationPayload {
  title?: string;
  isFavorite?: boolean;
  model?: string;
  initialMessage?: string;
}

export interface SendConversationMessageResponse {
  conversation: Conversation;
  userMessage: ConversationMessage;
  assistantMessage: ConversationMessage;
}
