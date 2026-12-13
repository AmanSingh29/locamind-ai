import { apiClient } from "@/utils/apiClient";
import type {
  Conversation,
  ConversationDetail,
  CreateConversationPayload,
  ListConversationsParams,
  ListConversationsResponse,
  SendConversationMessageResponse,
} from "@/types/conversation";

export async function createConversationApi(
  payload: CreateConversationPayload = {},
): Promise<Conversation> {
  const res = await apiClient<Conversation>("/api/v1/conversations", {
    method: "POST",
    body: payload,
  });

  if (!res.data) {
    throw new Error("Failed to create conversation");
  }

  return res.data;
}

export async function listConversationsApi(
  params: ListConversationsParams = {},
): Promise<ListConversationsResponse> {
  const res = await apiClient<ListConversationsResponse>(
    "/api/v1/conversations",
    {
      method: "GET",
      params: {
        page: params.page,
        limit: params.limit,
        isFavorite: params.isFavorite,
        isArchived: params.isArchived,
        search: params.search?.trim() || undefined,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
      },
    },
  );

  if (!res.data) {
    throw new Error("Failed to fetch conversations");
  }

  return res.data;
}

export async function getConversationByIdApi(
  id: string,
): Promise<ConversationDetail> {
  const res = await apiClient<ConversationDetail>(
    `/api/v1/conversations/${id}`,
    {
      method: "GET",
    },
  );

  if (!res.data) {
    throw new Error("Failed to fetch conversation details");
  }

  return res.data;
}

export async function renameConversationApi(
  id: string,
  title: string,
): Promise<Conversation> {
  const res = await apiClient<Conversation>(
    `/api/v1/conversations/${id}/title`,
    {
      method: "PATCH",
      body: { title },
    },
  );

  if (!res.data) {
    throw new Error("Failed to rename conversation");
  }

  return res.data;
}

export async function toggleFavoriteConversationApi(
  id: string,
  isFavorite?: boolean,
): Promise<Conversation> {
  const res = await apiClient<Conversation>(
    `/api/v1/conversations/${id}/favorite`,
    {
      method: "PATCH",
      body: isFavorite !== undefined ? { isFavorite } : {},
    },
  );

  if (!res.data) {
    throw new Error("Failed to update favorite status");
  }

  return res.data;
}

export async function toggleArchiveConversationApi(
  id: string,
  isArchived?: boolean,
): Promise<Conversation> {
  const res = await apiClient<Conversation>(
    `/api/v1/conversations/${id}/archive`,
    {
      method: "PATCH",
      body: isArchived !== undefined ? { isArchived } : {},
    },
  );

  if (!res.data) {
    throw new Error("Failed to update archive status");
  }

  return res.data;
}

export async function deleteConversationApi(id: string): Promise<{ id: string }> {
  const res = await apiClient<{ id: string }>(`/api/v1/conversations/${id}`, {
    method: "DELETE",
  });

  return res.data ?? { id };
}

export async function clearConversationsApi(
  keepFavorites = true,
): Promise<{ deletedCount: number }> {
  const res = await apiClient<{ deletedCount: number }>(
    "/api/v1/conversations",
    {
      method: "DELETE",
      params: { keepFavorites },
    },
  );

  return res.data ?? { deletedCount: 0 };
}

export async function sendConversationMessageApi(
  conversationId: string,
  message: string,
): Promise<SendConversationMessageResponse> {
  const res = await apiClient<SendConversationMessageResponse>(
    `/api/v1/conversations/${conversationId}/messages`,
    {
      method: "POST",
      body: { message },
    },
  );

  if (!res.data) {
    throw new Error("Failed to generate AI response");
  }

  return res.data;
}
